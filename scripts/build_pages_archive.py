#!/usr/bin/env python3
"""Build a self-contained GitHub Pages archive without altering its source."""
import argparse
import re
import shutil
from pathlib import Path
from urllib.parse import urlsplit, unquote
from html.parser import HTMLParser

p = argparse.ArgumentParser()
p.add_argument("--source", type=Path, required=True)
p.add_argument("--output", type=Path, required=True)
p.add_argument("--base-url", required=True)
args = p.parse_args()
source = args.source.resolve()
output = args.output.resolve()
base = args.base_url.rstrip("/")
parsed = urlsplit(base)
if parsed.scheme != "https" or not parsed.hostname or not parsed.hostname.endswith(".github.io"):
    raise SystemExit("Expected HTTPS github.io base URL")
prefix = parsed.path.rstrip("/")
if output == source or source in output.parents or output in source.parents:
    raise SystemExit("Keep source and output in separate directories")
if output.exists():
    raise SystemExit("Output must not already exist")
shutil.copytree(source, output, ignore=shutil.ignore_patterns(".git", ".github", "CNAME", "__pycache__", "scripts"))
(output / ".nojekyll").touch()

# Rewrite only URL references, never the displayed site name or primary texts.
domain = re.compile(r"(?:https?:)?//(?:www\.)?fetonte\.it(?=[:/?#\s\"'<>)]|$)", re.I)
old_pages = re.compile(r"https?://fetonte1960\.github\.io/Fetonte(?=[/?#\s\"'<>)]|$)", re.I)
old_prefix = re.compile(r"(?P<q>[\"'])/Fetonte(?=/)", re.I)
root_entries = sorted((x.name for x in output.iterdir() if x.name != ".nojekyll"), key=len, reverse=True)
entry = "|".join(re.escape(x) for x in root_entries)
root_quoted = re.compile(r"(?P<q>[\"'])(?P<path>/(?:" + entry + r")(?=[/?#\"']))")
root_css = re.compile(r"(?P<start>url\(\s*)(?P<path>/(?:" + entry + r")(?=[/?#)\s]))", re.I)
root_attr = re.compile(r"(?P<start>\b(?:href|src|data|action|poster)\s*=\s*)(?P<q>[\"']?)(?P<path>/(?!/)[^\s\"'<>]*)", re.I)

def prefix_path(path):
    if path == prefix or path.startswith(prefix + "/"):
        return path
    return prefix + path

extensions = {".html", ".htm", ".css", ".js", ".svg", ".xml", ".md"}
changed = 0
for file in sorted(output.rglob("*")):
    if not file.is_file() or file.suffix.lower() not in extensions:
        continue
    text = file.read_text(encoding="utf-8")
    new = old_pages.sub(base, domain.sub(base, text))
    new = old_prefix.sub(lambda m: m["q"] + prefix, new)
    new = root_quoted.sub(lambda m: m["q"] + prefix_path(m["path"]), new)
    new = root_css.sub(lambda m: m["start"] + prefix_path(m["path"]), new)
    new = root_attr.sub(lambda m: m["start"] + m["q"] + prefix_path(m["path"]), new)
    if domain.search(new) or old_pages.search(new):
        raise SystemExit("Unconverted site URL: " + str(file.relative_to(output)))
    if new != text:
        file.write_text(new, encoding="utf-8")
        changed += 1
(output / "robots.txt").write_text("User-agent: *\nAllow: /\nSitemap: " + base + "/sitemap.xml\n", encoding="utf-8")

class Links(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
    def handle_starttag(self, tag, attrs):
        self.links.extend(value for key, value in attrs if key in {"href", "src", "data", "poster", "action", "xlink:href"} and value)
    handle_startendtag = handle_starttag

missing = set()
bad_roots = set()
for file in sorted(output.rglob("*")):
    if not file.is_file() or file.suffix.lower() not in {".html", ".htm", ".svg"}:
        continue
    parser = Links()
    parser.feed(file.read_text(encoding="utf-8"))
    for link in parser.links:
        if link.startswith("#"):
            continue
        url = urlsplit(link)
        if url.scheme or url.netloc:
            if url.scheme in {"http", "https"} and url.netloc == parsed.netloc and (url.path == prefix or url.path.startswith(prefix + "/")):
                target = output / unquote(url.path[len(prefix):].lstrip("/"))
            else:
                continue
        elif url.path.startswith("/"):
            if not (url.path == prefix or url.path.startswith(prefix + "/")):
                bad_roots.add((str(file.relative_to(output)), link))
                continue
            target = output / unquote(url.path[len(prefix):].lstrip("/"))
        elif url.path:
            target = file.parent / unquote(url.path)
        else:
            continue
        if not target.exists():
            missing.add((str(file.relative_to(output)), link))
if bad_roots:
    for item in sorted(bad_roots):
        print("Unconverted root reference:", *item)
    raise SystemExit("Unconverted root references")
for item in sorted(missing):
    print("Existing or unresolved local reference:", *item)
for must in ("index.html", "eventi-fetonte/index.html", "eventi-fetonte/2100.html", "eventi-fetonte/sodoma.html", "sitemap.xml"):
    if not (output / must).is_file():
        raise SystemExit("Missing required page: " + must)
print(f"Archive built: {changed} text files rewritten, {len(missing)} local references to review.")
