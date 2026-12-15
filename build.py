"""Package the self-contained Foundry module and expose only project assets."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import json
import argparse
import re

ROOT = Path(__file__).resolve().parent
module = ROOT / "vesper-ui"
manifest = json.loads((module / "module.json").read_text())
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--repository", help="Public GitHub repository: OWNER/REPO")
parser.add_argument("--release-version", help="Fail if the release tag differs from module.json")
parser.add_argument("--output-dir", type=Path, default=ROOT / "artifacts")
args = parser.parse_args()
if args.release_version and args.release_version != manifest["version"]:
    parser.error("The release tag must match the version in vesper-ui/module.json")
if args.repository:
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", args.repository):
        parser.error("--repository must be OWNER/REPO")
    repository_url = f"https://github.com/{args.repository}"
    manifest_path = f"download/v{manifest['version']}/module.json" if "-" in manifest["version"] else "latest/download/module.json"
    manifest.update({
        "url": repository_url,
        "manifest": f"{repository_url}/releases/{manifest_path}",
        "download": f"{repository_url}/releases/download/v{manifest['version']}/{manifest['id']}-{manifest['version']}.zip",
        "bugs": f"{repository_url}/issues"
    })
output = args.output_dir.resolve()
output.mkdir(parents=True, exist_ok=True)
archive = output / f"{manifest['id']}-{manifest['version']}.zip"
manifest_bytes = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()

for path in manifest["esmodules"] + manifest["styles"]:
    assert (module / path).is_file(), f"Missing manifest asset: {path}"
for language in manifest["languages"]:
    json.loads((module / language["path"]).read_text())

with ZipFile(archive, "w", ZIP_DEFLATED) as bundle:
    for path in sorted(module.rglob("*")):
        if path.is_file() and not path.name.startswith("."):
            if path == module / "module.json":
                bundle.writestr(str(path.relative_to(ROOT)), manifest_bytes)
            else:
                bundle.write(path, path.relative_to(ROOT))

(output / "module.json").write_bytes(manifest_bytes)

with ZipFile(archive) as bundle:
    assert bundle.testzip() is None
    assert f"{manifest['id']}/module.json" in bundle.namelist()
    assert bundle.read(f"{manifest['id']}/module.json") == manifest_bytes

public = ROOT / "public"
public.mkdir(exist_ok=True)
for name in ["index.html", "vesper-ui", "preview", "artifacts", "tests"]:
    link = public / name
    if not link.exists() and not link.is_symlink():
        link.symlink_to(ROOT / name, target_is_directory=(ROOT / name).is_dir())

print(f"Built {archive.name} · {archive.stat().st_size:,} bytes")
