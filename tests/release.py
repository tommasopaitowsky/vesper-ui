"""Check GitHub release links and payloads without accessing GitHub."""
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile
import json
import subprocess
import sys

root = Path(__file__).resolve().parents[1]
source = root / "vesper-ui" / "module.json"
before = source.read_bytes()
version = json.loads(before)["version"]
with TemporaryDirectory(prefix="vesper-release-") as temporary:
    output = Path(temporary)
    result = subprocess.run([sys.executable, str(root / "build.py"), "--repository", "vesper-build-test/vesper-ui", "--release-version", version, "--output-dir", temporary], check=True, capture_output=True)
    manifest = json.loads((output / "module.json").read_bytes())
    base = "https://github.com/vesper-build-test/vesper-ui/releases/"
    manifest_path = f"download/v{version}/module.json" if "-" in version else "latest/download/module.json"
    assert manifest["manifest"] == base + manifest_path
    assert manifest["download"] == base + f"download/v{version}/vesper-ui-{version}.zip"
    assert manifest["compatibility"]["verified"] == "14"
    with ZipFile(output / f"vesper-ui-{version}.zip") as archive:
        assert archive.testzip() is None
        assert archive.read("vesper-ui/module.json") == (output / "module.json").read_bytes()
        for asset in manifest["esmodules"] + manifest["styles"]:
            assert f"vesper-ui/{asset}" in archive.namelist()
        assert "vesper-ui/templates/character/header.hbs" in archive.namelist()
        assert "vesper-ui/scripts/character-sheets.mjs" in archive.namelist()
    for arguments in [["--release-version", "invalid"], ["--repository", "invalid/owner/repo"]]:
        rejected = subprocess.run([sys.executable, str(root / "build.py"), *arguments], capture_output=True)
        assert rejected.returncode != 0
assert source.read_bytes() == before
print("PASS release packaging: stable manifest URL, pinned ZIP URL, identical embedded manifest, included assets, version/repository validation and unchanged source")
