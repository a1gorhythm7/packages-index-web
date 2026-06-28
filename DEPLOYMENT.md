# packages-index-web

This project uses a Git submodule to manage `packages-index` as an external dependency.

## Structure

- `packages-index/` - Git submodule pointing to https://github.com/ruyisdk/packages-index

## Setup

After cloning this repository, initialize the submodule:

```bash
git submodule update --init --recursive
```

## Update packages-index

To update packages-index to the latest version, run:

```bash
# Using the shell script
./scripts/update-packages-index.sh

# Or using git directly
git submodule update --remote packages-index
git commit -m "Update packages-index submodule"
git push
```

## Build

Configure your build process to read from the `packages-index` directory.
