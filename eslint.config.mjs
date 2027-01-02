/** The blank lines that Prettier doesn't add: it only keeps the ones it finds. Only layout, and "make format" adds them. */

import stylistic from "@stylistic/eslint-plugin";

/** A blank line between the comment that describes the file and the imports. */
const afterFileComment = {
  meta: { type: "layout", fixable: "whitespace", schema: [], messages: { blank: "Expected a blank line after the comment of the file." } },
  create: (context) => ({
    Program({ body }) {
      const comment = context.sourceCode.getAllComments().findLast(({ range }) => range[1] <= body[0]?.range[0]);
      if (comment?.type !== "Block" || body[0].type !== "ImportDeclaration") return;
      if (body[0].loc.start.line - comment.loc.end.line !== 1) return;
      context.report({ loc: comment.loc, messageId: "blank", fix: (fixer) => fixer.insertTextAfter(comment, "\n") });
    },
  }),
};

/** Code of more than one line, which gets a blank line before and after it. */
const LARGE = ["multiline-const", "multiline-let", "multiline-block-like", "multiline-export", "multiline-expression", "function", "class"];

export default [
  { ignores: ["**/*.min.js", "**/pkg/", "**/target/", "**/.venv/", "bindings/django/npdt/static/", "site/"] },
  {
    files: ["**/*.js", "**/*.mjs"],
    linterOptions: { reportUnusedDisableDirectives: "off" },
    plugins: { "@stylistic": stylistic, project: { rules: { "after-file-comment": afterFileComment } } },
    rules: {
      "project/after-file-comment": "error",
      "@stylistic/padding-line-between-statements": [
        "error",
        { blankLine: "always", prev: "*", next: LARGE },
        { blankLine: "always", prev: LARGE, next: "*" },
        { blankLine: "always", prev: "import", next: "*" },
        { blankLine: "any", prev: "import", next: "import" },
      ],
      "@stylistic/lines-between-class-members": ["error", "always", { exceptAfterSingleLine: true }],
    },
  },
];
