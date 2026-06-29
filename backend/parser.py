import os
from pathlib import Path
from copy import deepcopy
import tomli

def load_mirror_map(repo_path: str):
    config_path = Path(repo_path) / "config.toml"
    mirrors = {}

    if not config_path.exists():
        return mirrors

    with open(config_path, "rb") as f:
        try:
            config = tomli.load(f)
        except Exception as e:
            print(f"Error parsing {config_path}: {e}")
            return mirrors

    for mirror in config.get("mirrors", []):
        mirror_id = mirror.get("id")
        urls = mirror.get("urls", [])
        if mirror_id and urls:
            mirrors[mirror_id] = urls

    return mirrors

def resolve_mirror_urls(url: str, mirrors: dict[str, list[str]]):
    if url.startswith("http://") or url.startswith("https://"):
        return [url]

    if url.startswith("mirror://"):
        remainder = url[len("mirror://"):]
        mirror_id, _, relative_path = remainder.partition("/")
        base_urls = mirrors.get(mirror_id, [])
        if base_urls:
            resolved = []
            for base in base_urls:
                if relative_path:
                    resolved.append(base.rstrip("/") + "/" + relative_path.lstrip("/"))
                else:
                    resolved.append(base)
            return resolved

    return [url]

def augment_distfiles(data: dict, mirrors: dict[str, list[str]]):
    next_data = deepcopy(data)
    distfiles = next_data.get("distfiles")
    if isinstance(distfiles, list):
        for distfile in distfiles:
            urls = distfile.get("urls", [])
            if isinstance(urls, list):
                resolved_urls = []
                for url in urls:
                    for resolved_url in resolve_mirror_urls(url, mirrors):
                        if resolved_url not in resolved_urls:
                            resolved_urls.append(resolved_url)
                distfile["resolved_urls"] = resolved_urls
    return next_data

def load_data(repo_path: str):
    entities = []
    packages = []
    mirrors = load_mirror_map(repo_path)
    
    entities_dir = Path(repo_path) / "entities"
    if entities_dir.exists():
        for type_dir in entities_dir.iterdir():
            if not type_dir.is_dir() or type_dir.name.startswith("_"):
                continue
            for file_path in type_dir.glob("*.toml"):
                with open(file_path, "rb") as f:
                    try:
                        data = tomli.load(f)
                        # Extract the inner object matching the type (e.g. data['cpu'])
                        # Or just keep it as is
                        entities.append({
                            "type": type_dir.name,
                            "id": file_path.stem, # Will use stem as fallback, but better to extract id later
                            "file_path": str(file_path.relative_to(repo_path)),
                            "data": data
                        })
                    except Exception as e:
                        print(f"Error parsing {file_path}: {e}")

    packages_dir = Path(repo_path) / "packages"
    if packages_dir.exists():
        for cat_dir in packages_dir.iterdir():
            if not cat_dir.is_dir():
                continue
            for pkg_dir in cat_dir.iterdir():
                if not pkg_dir.is_dir():
                    continue
                for file_path in pkg_dir.glob("*.toml"):
                    with open(file_path, "rb") as f:
                        try:
                            data = tomli.load(f)
                            packages.append({
                                "category": cat_dir.name,
                                "package": pkg_dir.name,
                                "version": file_path.stem,
                                "file_path": str(file_path.relative_to(repo_path)),
                                "data": augment_distfiles(data, mirrors)
                            })
                        except Exception as e:
                            print(f"Error parsing {file_path}: {e}")
                            
    return entities, packages, mirrors
