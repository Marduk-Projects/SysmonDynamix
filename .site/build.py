import argparse
import csv
import json
import os
from pathlib import Path
import re
import shutil
from urllib.parse import quote
import xml.etree.ElementTree as ET

from jinja2 import Environment, FileSystemLoader, StrictUndefined, select_autoescape


SITE = Path(__file__).resolve().parent
if os.name == "nt" and not str(SITE).startswith("\\\\?\\"):
    SITE = Path("\\\\?\\" + str(SITE))
ROOT = SITE.parent
OUT = SITE / "_site"
DOMAIN = (SITE / "CNAME").read_text().strip() if (SITE / "CNAME").exists() else ""
ORIGIN = os.environ.get("SITE_ORIGIN") or ("https://" + DOMAIN if DOMAIN else "")
TIERS = {
    "ttp": ("confirmed-technique", "Confirmed Technique"),
    "anomaly": ("behavioral-signal", "Behavioral Signal"),
    "hunting": ("investigative-coverage", "Investigative Coverage"),
    "unclassified": ("unclassified", "Unclassified"),
}
PAGES = [
    ("/", "index", "Sysmon configuration catalog and XML builder", "Discover Windows and Linux Sysmon detections mapped to MITRE ATT&CK. Browse the XML catalog or build a configuration for your environment.", "WebSite"),
    ("/explore/", "explore", "Explore Sysmon configurations", "Search the catalog by config name, operating system, Sysmon event type or MITRE ATT&CK technique and select detections for your build.", "CollectionPage"),
    ("/build/", "build", "Build a Sysmon configuration", "Merge selected detection rules or choose Sysmon Event IDs to download a Windows or Linux XML configuration.", "WebApplication"),
    ("/catalog/", "catalog", "Sysmon configuration directory", "Browse the full directory of Windows and Linux Sysmon configurations, detection descriptions and downloadable XML files.", "CollectionPage"),
    ("/about/", "about", "About Sysmon Dynamix", "Learn how Sysmon Dynamix maps Windows and Linux detection rules to MITRE ATT&CK and builds custom XML configurations.", "AboutPage"),
    ("/third-party-notices/", "notices", "Third-party notices", "Attribution and license terms for detection content and MITRE ATT&CK mappings in Sysmon Dynamix.", "WebPage"),
    ("/404.html", "404", "Page not found", "Find a Sysmon configuration in the catalog.", "WebPage"),
]


def slugify(value):
    return re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")


def load_catalog():
    configs = ROOT / "configs"
    files = {}
    for file in configs.rglob("*.xml"):
        raw = file.read_bytes()
        comments = re.findall(rb"<!--.*?-->", raw, re.S)
        if len(comments) != 1 or b"MARDUK" not in comments[0] or raw.index(comments[0]) > raw.index(b"<Sysmon"):
            raise ValueError(f"{file}: expected exactly one leading Marduk banner")
        doc = ET.fromstring(raw)
        events = []
        groups = doc.findall("./EventFiltering/RuleGroup")
        if not groups or doc.tag != "Sysmon":
            raise ValueError(f"{file}: missing Sysmon rule groups")
        for group in groups:
            if group.get("groupRelation") != "or":
                raise ValueError(f"{file}: unsupported outer rule relation")
            for event in group:
                if event.get("onmatch") not in ("include", "exclude") or any(
                        rule.tag != "Rule" or rule.get("groupRelation") not in ("and", "or") for rule in event):
                    raise ValueError(f"{file}: expected explicit named event rules")
                events.append(event.tag)
        files[file.relative_to(configs).as_posix()] = sorted(set(events))

    catalog, slugs, registered = [], set(), set()
    with (SITE / "catalog/configs.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            filename = row["xml_filename"].strip()
            events = files[filename]
            paths = set(row["ttp_paths"].split(";"))
            if filename not in paths or paths - files.keys():
                raise ValueError(f"{filename}: missing technique copy")
            registered.update(paths)
            os_name = row["os"].lower()
            if os_name not in ("windows", "linux") or not filename.startswith(os_name + "/"):
                raise ValueError(f"{filename}: invalid OS")
            tier, label = TIERS[row["tier"].lower()]
            technique = row["technique"].upper()
            slug = "-".join([os_name, slugify(technique), slugify(row["name"]), slugify(Path(filename).stem)])
            if slug in slugs:
                raise ValueError(f"Duplicate config URL: {slug}")
            slugs.add(slug)
            contributors = []
            for handle in row.get("contributors", "").split(";"):
                handle = handle.strip()
                if handle:
                    contributors.append(dict(name=handle, url="https://github.com/" + quote(handle, safe="-")))
            references = [url.strip() for url in row.get("references", "").split(";") if url.strip()]
            catalog.append(dict(slug=slug, title=row["name"], description=row["description"], os=os_name,
                                tier=tier, tier_label=label, tactic=row["tactic"].lower(), technique=technique,
                                technique_name=row["technique_name"], event_types=events, xml_filename=filename,
                                xml_url="/assets/configs/" + quote(filename, safe="/!'()*"),
                                detail_url=f"/configs/{slug}/", references=references, contributors=contributors,
                                revision=row.get("revision", "1") or "1",
                                change_status=(row.get("change_status", "unchanged") or "unchanged").lower()))
    if registered != files.keys():
        raise ValueError(f"Unlisted files: {sorted(files.keys() - registered)}")
    return catalog


def build(base):
    catalog = load_catalog()
    env = Environment(loader=FileSystemLoader(Path(__file__).resolve().parent / "templates"), autoescape=select_autoescape(["html"]),
                      undefined=StrictUndefined, trim_blocks=True, lstrip_blocks=True)
    if OUT.resolve().parent != SITE.resolve():
        raise ValueError("Invalid output path")
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SITE / "assets", OUT / "assets")
    shutil.copytree(ROOT / "licenses", OUT / "licenses")
    if (SITE / "CNAME").exists():
        shutil.copyfile(SITE / "CNAME", OUT / "CNAME")
    (OUT / ".nojekyll").touch()
    (OUT / "assets/manifest.json").write_text(json.dumps(catalog, ensure_ascii=False), encoding="utf-8")
    search_index = {}
    sitemap = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")

    def render(route, template, title, description, kind, **context):
        canonical = ORIGIN + base + route
        schema = {"@context": "https://schema.org", "@type": kind, "name": title, "url": canonical,
                  "description": description, "inLanguage": "en"}
        if kind == "TechArticle":
            entry = context["entry"]
            schema.update(headline=title, mainEntityOfPage=canonical, author={"@type": "Organization", "name": "Marduk"},
                          about={"@type": "Thing", "name": entry["technique_name"], "identifier": entry["technique"]},
                          keywords=entry["event_types"])
            schema = {"@context": "https://schema.org", "@graph": [schema, {"@type": "BreadcrumbList",
                      "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Explore", "item": ORIGIN + base + "/explore/"},
                                          {"@type": "ListItem", "position": 2, "name": title, "item": canonical}]}]}
        elif kind == "WebApplication":
            schema.update(applicationCategory="SecurityApplication", operatingSystem="Any with a web browser")
        output = OUT / route.lstrip("/")
        if route.endswith("/"):
            output /= "index.html"
        output.parent.mkdir(parents=True, exist_ok=True)
        output.write_text(env.get_template(template + ".html").render(base=base, origin=ORIGIN, route=route,
                          title=title, description=description, canonical=canonical, schema=schema, **context), encoding="utf-8")
        if route != "/404.html":
            ET.SubElement(ET.SubElement(sitemap, "url"), "loc").text = canonical

    for page in PAGES:
        render(*page, catalog=catalog, config_count=len(catalog), technique_count=len({entry["technique"] for entry in catalog}))
    for entry in catalog:
        source = ROOT / "configs" / entry["xml_filename"]
        asset = OUT / "assets/configs" / entry["xml_filename"]
        asset.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(source, asset)
        xml_root = ET.parse(source).getroot()
        searchable = [entry["title"], entry["description"], entry["technique"], entry["technique_name"],
                      *entry["event_types"], *entry["references"]]
        for node in xml_root.iter():
            searchable.append(node.tag)
            searchable.extend(f"{key} {value}" for key, value in node.attrib.items())
            if node.text and node.text.strip():
                searchable.append(node.text.strip())
        search_index[entry["slug"]] = " ".join(searchable).casefold()
        description = entry["description"] or f'{entry["title"]}: {entry["os"]} Sysmon detection configuration.'
        render(entry["detail_url"], "config", entry["title"], description[:300], "TechArticle", entry=entry)
    (OUT / "assets/search-index.json").write_text(json.dumps(search_index, ensure_ascii=False), encoding="utf-8")
    ET.ElementTree(sitemap).write(OUT / "sitemap.xml", encoding="utf-8", xml_declaration=True)
    (OUT / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {ORIGIN}{base}/sitemap.xml\n", encoding="utf-8")
    print(f"Built {len(catalog)} config pages with {len(sitemap)} indexable URLs.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base-path", default="")
    args = parser.parse_args()
    build("/" + args.base_path.strip("/") if args.base_path.strip("/") else "")
