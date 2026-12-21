from pathlib import Path
import sys
import numpy as np

ROOT = Path(__file__).resolve().parent.parent


def test_python_version():
    assert sys.version_info >= (3, 11)


def test_virtual_environment():
    assert sys.prefix != sys.base_prefix


def test_numpy():
    assert np.isclose(np.pi, 3.141592653589793)


def test_index_html():
    assert (ROOT / "index.html").is_file()


def test_readme():
    assert (ROOT / "README.md").is_file()


def test_gitignore():
    assert (ROOT / ".gitignore").is_file()


def test_project_directories():
    directories = [
        "assets",
        "css",
        "js",
        "data",
        "pages",
        "tools",
        "tests",
        "docs",
        "vendor",
    ]

    for directory in directories:
        assert (ROOT / directory).is_dir()


def test_jewellery_categories():
    categories = [
        "rings",
        "earrings",
        "necklaces",
        "bracelets",
        "bangles",
        "pendants",
        "brooches",
    ]

    for category in categories:
        assert (ROOT / "js" / "jewellery" / category).is_dir()


def test_threejs_setup():
    file = ROOT / "tests" / "three-test.html"
    assert file.is_file()

    content = file.read_text(encoding="utf-8")

    assert "three.module.js" in content
    assert "OrbitControls" in content
    assert "WebGLRenderer" in content


def test_github_pages_configuration():
    assert (ROOT / ".nojekyll").is_file()
