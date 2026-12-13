/** Which part of the code may depend on which. Checked by `npm run deps`. */
module.exports = {
  forbidden: [
    {
      name: "shared-depends-on-nothing",
      comment: "Date and duration helpers know nothing about the sub-domains.",
      severity: "error",
      from: { path: "^lib/domain/shared/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^lib/domain/(tracking|accounting|insights|backup)/" },
    },
    {
      name: "tracking-depends-on-nothing",
      comment: "Time logs and their rules stand on their own.",
      severity: "error",
      from: { path: "^lib/domain/tracking/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^lib/domain/(accounting|insights|backup)/" },
    },
    {
      name: "accounting-depends-on-tracking",
      comment: "Accounting builds on time logs only.",
      severity: "error",
      from: { path: "^lib/domain/accounting/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^lib/domain/(insights|backup)/" },
    },
    {
      name: "insights-depends-on-tracking-and-accounting",
      comment: "Statistics may use time logs and accounting.",
      severity: "error",
      from: { path: "^lib/domain/insights/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^lib/domain/(backup)/" },
    },
    {
      name: "backup-depends-on-tracking",
      comment: "The backup format knows time logs only.",
      severity: "error",
      from: { path: "^lib/domain/backup/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^lib/domain/(accounting|insights)/" },
    },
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
