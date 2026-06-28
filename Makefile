# 更新 packages-index submodule 到最新版本
.PHONY: update-packages-index
update-packages-index:
	@echo "Updating packages-index submodule..."
	@git submodule update --remote packages-index
	@git add packages-index
	@echo " packages-index updated! Please commit the changes."

# 初始化并更新 submodule（用于新克隆的仓库）
.PHONY: init-submodule
init-submodule:
	@git submodule update --init --recursive

# 构建项目（示例占位）
.PHONY: build
build:
	@echo "Build step not configured yet."

# 清理
.PHONY: clean
clean:
	@echo "Clean step not configured yet."
