EXTENSIONS := $(notdir $(wildcard packages/*))

BUILD_DIR := out
VSIX_PACKAGES := $(EXTENSIONS:%=$(BUILD_DIR)/%.vsix)

.PHONY: all clean var-%
all: $(VSIX_PACKAGES)
clean:
	@rm -rf $(BUILD_DIR)

$(BUILD_DIR):
	@mkdir -p $(BUILD_DIR)

node_modules: package.json pnpm-workspace.yaml $(EXTENSIONS:%=packages/%/package.json)
	pnpm install
	@touch $@

.SECONDEXPANSION:
$(BUILD_DIR)/%.vsix: node_modules .vscodeignore $$(shell find packages/$$* -name node_modules -prune -o -name out -prune -o -name .vscode-test -prune -o -name .git -prune -o -type f ! -name '* *' -print) | $(BUILD_DIR)
	cd packages/$* && pnpm exec vsce package --no-dependencies --ignoreFile ../../.vscodeignore -o ../../$@

var-%:
	@echo '$*=$($*)'
