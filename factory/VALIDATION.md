# Validation focus

The default lens is runtime correctness: launch the generated program and
exercise its basic controls. Syntax checks alone do not prove it starts.
The validator should choose checks suitable for the current task and seed,
and report concrete failures without editing the work or plan.

The doer records findings as subtasks and repairs them. Only accepted work
is committed; the planner then marks the task done. A pass stops after
three unsuccessful attempts by default, leaving rejected work for inspection.

Use --lens to choose another focus, --attempts to change the retry limit,
--agent to choose the harness for all roles, or --doer to override just the doer.
