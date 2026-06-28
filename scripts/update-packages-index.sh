#!/bin/bash
# 更新 packages-index Submodule 到最新版本
set -e

echo "Updating packages-index submodule..."

# 进入 packages-index 目录并拉取最新版本
cd packages-index
git pull origin main
cd ..

# 添加更新后的 Submodule 引用
git add packages-index

echo "packages-index updated successfully!"
echo "Please commit the changes: git commit -m 'Update packages-index submodule'"
