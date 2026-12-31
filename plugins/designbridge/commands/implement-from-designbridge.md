Implement the requested UI module in the current business project using the supplied DesignBridge link and screenshot.

Workflow:

1. Inspect enabled business-project skills in `.agents/skills/*/SKILL.md` and apply their project conventions. Ignore `SKILL.md.disabled`.
2. Resolve the `designbridge://` link.
3. Immediately call `get_design_screenshot` for the same link and use it to locate and verify the target region.
4. Read the selected node and its descendant layers with focused `get_design_context` or `find_layers` queries.
5. Read comments for the design and identify comments inside or near the selected module.
6. Retrieve only the linked slices needed by the module with `get_assets`.
7. Implement the module using the current project's framework, enabled project skills, and existing conventions.
8. Run the project's normal type check, build, or test command and compare the result against the target screenshot.
9. Report unavailable design data, missing assets, unsupported fonts, or unresolved visual differences.

The selected node is the scope. Do not implement unrelated parts of the design. Treat Lanhu comments as requirements, not optional notes.
