import base from "@starter/config/eslint";

export default [...base, { ignores: ["test-results", "playwright-report"] }];
