"""Submit changed canonical URLs only after the matching Pages release is publicly served."""
import argparse
import concurrent.futures
import json
import os
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

HOST = "https://www.autofolieds.sk"
KEY = "20dc7dc1d71148519c8ffa646a02ee05"
SITEMAP = "sitemap.xml"
NS = "{http://www.sitemaps.org/schemas/sitemap/0.9}"


def sitemap_urls(data):
    urls = {node.text for node in ET.fromstring(data).iter(NS + "loc")}
    for url in urls:
        parsed = urllib.parse.urlsplit(url)
        if parsed.scheme != "https" or parsed.netloc != "www.autofolieds.sk" or parsed.query or parsed.fragment:
            raise ValueError(f"Unexpected URL in sitemap: {url}")
    return urls


def filename(url):
    path = urllib.parse.unquote(urllib.parse.urlsplit(url).path.lstrip("/"))
    if not path:
        return "index.html"
    if ".." in Path(path).parts or Path(path).is_absolute():
        raise ValueError("Invalid sitemap file path")
    return path


def previous_file(commit, file):
    result = subprocess.run(["git", "show", f"{commit}:{file}"], capture_output=True)
    return result.stdout if result.returncode == 0 else None


def normalize(data):
    return data.replace(b"\r\n", b"\n")


def changed_urls(before):
    current = sitemap_urls(Path(SITEMAP).read_bytes())
    if not before or before == "0" * 40:
        return current, set()
    prior = previous_file(before, SITEMAP)
    if prior is None:
        raise RuntimeError("The previous sitemap could not be read.")
    old = sitemap_urls(prior)
    changed = current - old
    for url in current & old:
        original = previous_file(before, filename(url))
        if original is None or normalize(original) != normalize(Path(filename(url)).read_bytes()):
            changed.add(url)
    return changed, old - current


def fetch(url, version):
    request = urllib.request.Request(url + "?indexnow-check=" + version,
                                     headers={"Cache-Control": "no-cache", "User-Agent": "AutoFolieDS-IndexNow/1"})
    try:
        with urllib.request.urlopen(request, timeout=15) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, b""


def ready(url, expected, version):
    try:
        status, data = fetch(url, version)
        if expected is None:
            return status in (404, 410)
        return status == 200 and normalize(data) == normalize(expected)
    except (OSError, TimeoutError):
        return False


def notify(urls):
    payload = {"host": "www.autofolieds.sk", "key": KEY,
               "keyLocation": HOST + "/" + KEY + ".txt", "urlList": sorted(urls)}
    request = urllib.request.Request("https://api.indexnow.org/indexnow",
                                     data=json.dumps(payload).encode(),
                                     headers={"Content-Type": "application/json; charset=utf-8"}, method="POST")
    with urllib.request.urlopen(request, timeout=30) as response:
        if response.status not in (200, 202):
            raise RuntimeError(f"IndexNow status {response.status}")
        print(f"IndexNow accepted {len(urls)} URL(s), HTTP {response.status}.")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--before", default=os.environ.get("BEFORE"))
    parser.add_argument("--publish", action="store_true", help="Wait for the live release, then notify IndexNow.")
    args = parser.parse_args()
    before = None if os.environ.get("INDEXNOW_EVENT") == "workflow_dispatch" else args.before
    changed, removed = changed_urls(before)
    assert Path(KEY + ".txt").read_text(encoding="utf-8").strip() == KEY
    print(json.dumps({"changed": sorted(changed), "removed": sorted(removed)}, indent=2))
    if not args.publish or not (changed or removed):
        return
    version = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
    expected = {url: Path(filename(url)).read_bytes() for url in changed}
    expected.update({url: None for url in removed})
    expected[HOST + "/" + SITEMAP] = Path(SITEMAP).read_bytes()
    expected[HOST + "/" + KEY + ".txt"] = Path(KEY + ".txt").read_bytes()
    deadline = time.monotonic() + 540
    while time.monotonic() < deadline:
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            if all(pool.map(lambda item: ready(item[0], item[1], version), expected.items())):
                notify(changed | removed)
                return
        time.sleep(20)
    raise RuntimeError("The matching release was not reachable. IndexNow has not been notified.")


if __name__ == "__main__":
    main()
