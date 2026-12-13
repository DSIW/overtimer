/** Which part of the code may depend on which. Checked by `npm run deps`. */
module.exports = {
  forbidden: [
    {
      name: "domain-is-independent",
      comment:
        "The domain imports nothing from the other layers, so it stays testable on its own.",
      severity: "error",
      from: { path: "^lib/domain/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^lib/(application|infrastructure|interface)/" },
    },
    {
      name: "ui-goes-through-application",
      comment:
        "The UI reaches storage, files and notifications through the application layer.",
      severity: "error",
      from: { path: "^(lib/interface|pages)/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^lib/infrastructure/" },
    },
    {
      name: "dexie-only-in-infrastructure",
      comment:
        "Only the infrastructure knows the database. dexie-react-hooks is a separate package.",
      severity: "error",
      from: { pathNot: "^lib/infrastructure/" },
      to: { path: "^node_modules/dexie/" },
    },
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsConfig: { fileName: "tsconfig.json" },
    tsPreCompilationDeps: true,
  },
};
