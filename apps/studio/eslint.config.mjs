import next from "eslint-config-next";
// React Compiler advisory rules stay visible as warnings: forms copy loaded data into state on mount, which is intended here.
export default [...next, { ignores: [".next/**"] }, { rules: { "react-hooks/set-state-in-effect": "warn", "react-hooks/refs": "warn" } }];
