EXTENSIONS := $(notdir $(wildcard packages/*))
BUNDLES := $(patsubst %/src/extension.ts,%/out/extension.js,$(wildcard packages/*/src/extension.ts))
TESTED := $(patsubst packages/%/.vscode-test.mjs,%,$(wildcard packages/*/.vscode-test.mjs))

BUILD_DIR := out
VSIX_PACKAGES := $(EXTENSIONS:%=$(BUILD_DIR)/%.vsix)
ESBUILD := pnpm exec esbuild --bundle --platform=node --format=cjs --external:vscode --sourcemap

.PHONY: all clean test var-%
all: $(VSIX_PACKAGES)
clean:
	@rm -rf $(BUILD_DIR) $(EXTENSIONS:%=packages/%/out)

test: $(TESTED:%=test-%)
	pnpm exec eslint $(BUNDLES:%/out/extension.js=%/src)

test-%: packages/%/out/extension.js
	$(ESBUILD) packages/$*/src/test/*.test.ts --outdir=packages/$*/out/test
	cd packages/$* && pnpm exec vscode-test

$(BUILD_DIR):
	@mkdir -p $(BUILD_DIR)

node_modules: package.json pnpm-workspace.yaml $(EXTENSIONS:%=packages/%/package.json)
	pnpm install
	@touch $@

.SECONDEXPANSION:
packages/%/out/extension.js: node_modules tsconfig.json $$(shell find packages/$$*/src -name '*.ts')
	pnpm exec tsc
	$(ESBUILD) --minify packages/$*/src/extension.ts --outfile=$@

$(BUILD_DIR)/%.vsix: node_modules .vscodeignore $$(subst src/extension.ts,out/extension.js,$$(wildcard packages/$$*/src/extension.ts)) $$(shell find packages/$$* -name node_modules -prune -o -name out -prune -o -name .vscode-test -prune -o -name .git -prune -o -type f ! -name '* *' -print) | $(BUILD_DIR)
	cd packages/$* && pnpm exec vsce package --no-dependencies --ignoreFile ../../.vscodeignore -o ../../$@

var-%:
	@echo '$*=$($*)'
