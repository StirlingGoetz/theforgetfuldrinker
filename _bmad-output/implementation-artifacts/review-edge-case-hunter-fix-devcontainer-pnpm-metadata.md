# Edge Case Hunter review prompt

Invoke the `bmad-review-edge-case-hunter` skill on this diff:

```diff
diff --git a/package.json b/package.json
--- a/package.json
+++ b/package.json
@@ -1,4 +1,5 @@
 {
+  "packageManager": "pnpm@11.15.0",
   "dependencies": {
     "bmad-method": "^6.10.0"
   }
diff --git a/pnpm-workspace.yaml b/pnpm-workspace.yaml
new file mode 100644
--- /dev/null
+++ b/pnpm-workspace.yaml
@@ -0,0 +1,3 @@
+packages:
+  - "apps/*"
+  - "packages/*"
```
