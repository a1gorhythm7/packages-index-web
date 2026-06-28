import os
from pathlib import Path
import tomli

def load_data(repo_path: str):
    entities = []
    packages = []
    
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
                                "data": data
                            })
                        except Exception as e:
                            print(f"Error parsing {file_path}: {e}")
                            
    return entities, packages
