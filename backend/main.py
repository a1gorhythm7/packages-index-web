from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
import os
from pathlib import Path
from parser import load_data

app = FastAPI(title="Packages Index API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load data into memory at startup
REPO_PATH = Path(__file__).parent.parent / "packages-index"
ENTITIES, PACKAGES, MIRRORS = load_data(str(REPO_PATH))

def get_entity_id(entity):
    # The true ID used in relationships is the filename stem
    return entity["id"]

def get_entity_display_name(entity):
    t = entity["type"]
    data = entity["data"]
    if t in data and "display_name" in data[t]:
        return data[t]["display_name"]
    if t in data and "variant_name" in data[t]:
        return data[t]["variant_name"]
    return entity["id"]

@app.get("/api/entities")
def get_entities(type: str = None, q: str = None):
    res = []
    for e in ENTITIES:
        if type and e["type"] != type:
            continue
        
        name = get_entity_display_name(e)
        eid = get_entity_id(e)
        
        if q and q.lower() not in name.lower() and q.lower() not in eid.lower():
            continue
            
        res.append({
            "type": e["type"],
            "id": eid,
            "display_name": name,
            "related": e["data"].get("related", []),
            "file_path": e["file_path"]
        })
    return res

@app.get("/api/entities/{type}/{id}")
def get_entity_detail(type: str, id: str):
    for e in ENTITIES:
        if e["type"] == type and get_entity_id(e) == id:
            return e
    return {"error": "not found"}

@app.get("/api/packages")
def get_packages(category: str = None, package: str = None, q: str = None):
    res = []
    for p in PACKAGES:
        if category and p["category"] != category:
            continue
        if package and p["package"] != package:
            continue
            
        meta = p["data"].get("metadata", {})
        desc = meta.get("desc", "")
        
        if q and q.lower() not in p["package"].lower() and q.lower() not in desc.lower():
            continue
            
        res.append({
            "category": p["category"],
            "package": p["package"],
            "version": p["version"],
            "desc": desc,
            "file_path": p["file_path"]
        })
    return res

@app.get("/api/packages/{category}/{package}/{version}")
def get_package_detail(category: str, package: str, version: str):
    for p in PACKAGES:
        if p["category"] == category and p["package"] == package and p["version"] == version:
            return p
    return {"error": "not found"}

@app.get("/api/hierarchy")
def get_hierarchy():
    # Return a mapping that helps the UI build a tree
    # arch -> uarch -> cpu -> device-variant -> device -> image-combo -> packages
    # We will build a simple adjacency list
    relations = {} # "type:id" -> list of "type:id"
    for e in ENTITIES:
        my_ref = f"{e['type']}:{get_entity_id(e)}"
        for rel in e["data"].get("related", []):
            if rel not in relations:
                relations[rel] = []
            relations[rel].append(my_ref)
            
        # For image-combo, it also relates to package atoms
        if e["type"] == "image-combo":
            atoms = e["data"].get("image-combo", {}).get("package_atoms", [])
            for atom in atoms:
                # atom format: category/package
                if my_ref not in relations:
                    relations[my_ref] = []
                relations[my_ref].append(f"package:{atom}")

    return relations
