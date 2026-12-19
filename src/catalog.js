'use strict';

/**
 * The ClearError catalog.
 *
 * Every entry describes one recognizable kind of error message:
 *   - id       unique stable identifier
 *   - match    RegExp tested against the normalized message
 *   - title    one-line plain-English verdict (plain text, no markdown)
 *   - plain    what is wrong (markdown allowed)
 *   - why      why it usually happens (markdown allowed)
 *   - fix      what to do about it (markdown allowed)
 *   - languages optional list of VS Code language ids the entry applies to
 *
 * Templates may use {0} (whole match), {1}..{n} (capture groups).
 * Entries are tried top to bottom, so specific messages must come before
 * generic ones. The catalog is intentionally language-agnostic: anything not
 * listed here still gets a cleaned-up, plain-English explanation from the
 * generic heuristics in explain.js.
 */

function entry(id, match, texts, options = {}) {
  return {
    id,
    match,
    title: texts.title,
    plain: texts.plain,
    why: texts.why,
    fix: texts.fix,
    languages: options.languages || null,
  };
}

const catalog = [
  // ===========================================================================
  // JavaScript / TypeScript
  // ===========================================================================
  entry('js.cannot-find-name', /Cannot find name '([^']+)'/, {
    title: "'{1}' is used but never defined",
    plain: "The code refers to `{1}`, but nothing named `{1}` exists at this point.",
    why: "It was never declared, it lives in another scope or file and wasn't imported, or the name is misspelled.",
    fix: "Fix the spelling, declare `{1}` before using it, or import it from the file or package that defines it. If it comes from a library, make sure the library and its type definitions are installed.",
  }, { languages: ['javascript', 'javascriptreact', 'typescript', 'typescriptreact'] }),

  entry('ts.cannot-find-module', /Cannot find module '([^']+)' or its corresponding type declarations/, {
    title: "The module '{1}' can't be found",
    plain: "An `import` or `require` points at `{1}`, but TypeScript can't resolve it to a file or package.",
    why: "The package isn't installed, the path is wrong, the file has a different extension or casing, or `node_modules` is missing.",
    fix: "Check the import path (relative imports need `./` or `../`). Install the package if it's a dependency (`npm install {1}`). If it's a local file, confirm it exists with exactly that name and extension.",
  }),

  entry('js.module-not-found', /Module not found: Can't resolve '([^']+)'/, {
    title: "The bundler can't resolve '{1}'",
    plain: "Webpack (or a similar bundler) tried to include `{1}` and could not find it on disk.",
    why: "A typo in the import path, a missing dependency, or a file that was moved or deleted.",
    fix: "Verify the path's spelling and casing, install the package if it should come from `node_modules`, or remove the unused import.",
  }),

  entry('ts.property-missing', /Property '([^']+)' does not exist on type '([^']+)'/, {
    title: "'{2}' has no property '{1}'",
    plain: "You accessed `.{1}` on a value of type `{2}`, but that type doesn't define it.",
    why: "Typo in the member name, the value is a different type than you think, or the property is added dynamically at runtime.",
    fix: "Check the spelling and the type. If the property really exists at runtime, extend the type (an interface or a type assertion), or narrow the value first. Use `console.log(value)` / hover in the editor to see its actual type.",
  }),

  entry('ts.argument-type', /Argument of type '([^']+)' is not assignable to parameter of type '([^']+)'/, {
    title: "A function received the wrong type",
    plain: "You passed a value of type `{1}` where the function expects `{2}`.",
    why: "The function signature requires `{2}`, but the expression you gave it evaluates to `{1}`. Usually a wrong variable, a missing conversion, or an outdated signature.",
    fix: "Pass a `{2}`: convert the value (for example `Number(...)`, `String(...)`, or a type guard), or fix the function's parameter type if `{1}` is actually correct.",
  }),

  entry('ts.type-assign', /Type '([^']+)' is not assignable to type '([^']+)'/, {
    title: "Can't assign '{1}' to '{2}'",
    plain: "A value of type `{1}` is being stored where a `{2}` is required.",
    why: "The variable, parameter or return type says `{2}`, but the expression produces `{1}`.",
    fix: "Either change the value to produce a `{2}` (convert, validate, or narrow it first), or widen the target type to include `{1}`. If you are certain the value is valid, use a cast as a last resort.",
  }),

  entry('ts.possibly-null', /Object is possibly '(null|undefined)'/, {
    title: "A value might be {1} here",
    plain: "Strict null checks are on, and the value could be `{1}` at this point.",
    why: "Something that can return `null`/`undefined` (a lookup, an optional property, a function result) is used without checking it first.",
    fix: "Check before using it (`if (value) { ... }`), use optional chaining (`value?.property`), provide a default (`value ?? fallback`), or throw early if `{1}` should be impossible.",
  }),

  entry('ts.possibly-null-var', /'([^']+)' is possibly '(null|undefined)'/, {
    title: "'{1}' might be {2} here",
    plain: "`{1}` may be `{2}` at this point, and the code uses it as if it definitely has a value.",
    why: "Its type includes `{2}` (an optional field, a lookup result, an uninitialized variable) and there is no check before this line.",
    fix: "Narrow it first: `if ({1} == null) return;`, `{1}?.something`, or `{1} ?? fallback`. If it can never be `{2}` here, fix the type or initialize it.",
  }),

  entry('ts.arg-count', /Expected (\d+) arguments?, but got (\d+)/, {
    title: "Wrong number of arguments ({2} instead of {1})",
    plain: "A function that takes `{1}` argument(s) was called with `{2}`.",
    why: "A parameter is missing, an extra one was added, or the function signature changed without updating callers.",
    fix: "Match the call to the signature: add the missing argument(s) or remove the extras. Hover the function in the editor to see exactly what it expects.",
  }),

  entry('js.read-undefined', /Cannot read propert(?:y|ies) of (undefined|null) \(reading '([^']+)'\)/, {
    title: "Reading '{2}' from {1}",
    plain: "The code tried to read `.{2}` of a value that is `{1}`.",
    why: "Something you expected to be an object is `{1}`: a failed lookup, an uninitialized variable, a missing return value, or a property that doesn't exist.",
    fix: "Find where the value comes from and guard it: `if (!value) return;`, optional chaining (`value?.{2}`), or a default (`value ?? {}`). Log the value one line before the crash to see which assumption is wrong.",
  }),

  entry('js.not-a-function', /([\w$.\[\]]+) is not a function/, {
    title: "'{1}' is not a function",
    plain: "You called `{1}()` (or used it as a callback), but `{1}` is not a function.",
    why: "It's `undefined`, a string, an object, or something else. Often a typo, a missing import, a wrong property name, or an API that changed.",
    fix: "Check what `{1}` is with `console.log({1})` / `typeof {1}`. Fix the typo or import; if it's a callback, make sure you pass the function itself (`fn`) and not its result (`fn()`).",
  }),

  entry('js.duplicate-identifier', /Duplicate identifier '([^']+)'/, {
    title: "'{1}' is declared more than once",
    plain: "Two declarations in the same scope both define `{1}`.",
    why: "A variable is declared twice, or two imports bring in the same name.",
    fix: "Rename one of them, remove the duplicate declaration, or alias an import (`import { {1} as otherName }`).",
  }),

  entry('js.already-declared', /Identifier '([^']+)' has already been declared/, {
    title: "'{1}' is declared twice in the same scope",
    plain: "`let`/`const`/`class` declarations are block-scoped, and `{1}` already exists in this block.",
    why: "Redeclaring the same name, or two imports/exports colliding.",
    fix: "Remove one declaration, rename one, or move it into a different scope.",
  }),

  entry('js.unused-declared', /'([^']+)' is declared but its value is never read/, {
    title: "'{1}' is declared but never used",
    plain: "`{1}` exists but nothing reads it.",
    why: "Leftover code after a refactor, or a typo meant to reference `{1}` somewhere.",
    fix: "Delete it if it's dead code, or use it where you intended. Prefix with `_` if you must keep it for an API signature. This is a warning, not a crash.",
  }),

  entry('js.await-async', /await is only valid in async functions/, {
    title: "'await' is used outside an async function",
    plain: "`await` can only appear inside a function marked `async` (or at the top level of a module).",
    why: "The surrounding function is missing the `async` keyword, or the `await` is in a non-async callback.",
    fix: "Add `async` to the enclosing function, or move the `await` into an async function. Top-level `await` is allowed in ES modules.",
  }),

  entry('js.assign-const', /Assignment to constant variable/, {
    title: "A 'const' variable is being reassigned",
    plain: "The code assigns a new value to a variable declared with `const`.",
    why: "`const` only allows one assignment (the initial one).",
    fix: "Use `let` if the value must change, or stop reassigning it. Note that the contents of a `const` object/array can still be mutated.",
  }),

  entry('js.tdz', /Cannot access '([^']+)' before initialization/, {
    title: "'{1}' is used before it's initialized",
    plain: "`{1}` exists in this scope, but it's accessed before its declaration runs.",
    why: "`let`/`const`/`class` are hoisted but not initialized, so using them earlier throws (the temporal dead zone).",
    fix: "Move the use below the declaration, or move the declaration above. Watch for circular imports, which cause the same error across files.",
  }),

  entry('js.stack-overflow', /Maximum call stack size exceeded/, {
    title: "Infinite recursion (stack overflow)",
    plain: "Functions keep calling each other without stopping, until the call stack ran out of space.",
    why: "A recursive function has no working base case, or two functions call each other endlessly.",
    fix: "Add or fix the base case of the recursion, make sure the input shrinks on every call, and check for accidental recursion (a getter calling itself, an event handler re-triggering its event).",
  }),

  entry('js.not-defined', /([\w$]+) is not defined/, {
    title: "'{1}' is not defined",
    plain: "The code uses `{1}`, but there is no variable with that name in scope.",
    why: "A typo, a missing declaration, a missing import, or code running before the declaration.",
    fix: "Declare or import `{1}`. Check spelling and scope: a variable declared inside `if`/function blocks isn't visible outside it.",
  }, { languages: ['javascript', 'javascriptreact', 'typescript', 'typescriptreact'] }),

  entry('js.eslint-unused', /'([^']+)' is assigned a value but never used/, {
    title: "'{1}' is assigned but never used",
    plain: "A linter noticed that `{1}` gets a value that nothing ever reads.",
    why: "Leftover variable from an edit, or a mistake where another name should have been used.",
    fix: "Remove the variable, use it, or silence the rule for that line if it's intentional.",
  }),

  entry('js.react-key', /Each child in a list should have a unique "key" prop/, {
    title: "A list item is missing its 'key'",
    plain: "React renders a list of elements, but one or more don't have a unique `key` prop.",
    why: "Keys let React match items between renders. Without them it falls back to index-based matching and can mix up state.",
    fix: "Add `key={somethingUniqueAndStable}` to each element in the list (an id from your data, not the array index if the list can reorder).",
  }),

  // ===========================================================================
  // Python
  // ===========================================================================
  entry('py.indent-expected', /IndentationError: expected an indented block/, {
    title: "A block after a colon is missing its indentation",
    plain: "Python expects the body of a block (after `if`, `for`, `def`, `class`, `try`, … which end with `:`) to be indented on the next line.",
    why: "The next line isn't indented, the block is empty, or a line was accidentally dedented.",
    fix: "Indent the block under the line ending in `:`. If the block is intentionally empty, put `pass` as its body.",
  }),

  entry('py.indent-unexpected', /IndentationError: unexpected indent/, {
    title: "There is an indentation where none is expected",
    plain: "A line is indented more than the surrounding block, without a `:` block opener to justify it.",
    why: "An extra space or tab, mixed tabs and spaces, or a pasted line with the wrong indentation.",
    fix: "Align the line with the rest of its block. Configure the editor to insert spaces instead of tabs and show whitespace so the difference is visible.",
  }),

  entry('py.tab-error', /TabError: inconsistent use of tabs and spaces/, {
    title: "Tabs and spaces are mixed in the indentation",
    plain: "Python requires the indentation of a file to be consistent, but some lines use tabs and others use spaces.",
    why: "Code pasted from different sources, or an editor with different indentation settings.",
    fix: "Convert all indentation in the file to one style (Python style is 4 spaces). VS Code: run 'Convert Indentation to Spaces' from the command palette.",
  }),

  entry('py.module-not-found', /ModuleNotFoundError: No module named '([^']+)'/, {
    title: "Python can't find the module '{1}'",
    plain: "An `import` asked for `{1}`, but it isn't available in the Python environment VS Code is using.",
    why: "The package isn't installed, it's installed for a different interpreter, or the module name is misspelled.",
    fix: "For a third-party package, install it with the same interpreter VS Code uses: `python -m pip install {1}` (the import name is sometimes different from the package name). For your own file, check the spelling and that it's in the workspace or on `sys.path`.",
  }),

  entry('py.import-name', /ImportError: cannot import name '([^']+)' from '([^']+)'/, {
    title: "'{1}' can't be imported from '{2}'",
    plain: "`{2}` was found, but it doesn't define `{1}`.",
    why: "Typo in the name, a circular import, an outdated version of the package, or the name lives in a submodule.",
    fix: "Check the exact name in `{2}` (`dir({2})` or the docs), update the package if the API changed, and watch for circular imports between your own modules.",
  }),

  entry('py.name-error', /NameError: name '([^']+)' is not defined/, {
    title: "The name '{1}' doesn't exist yet",
    plain: "Python reached `{1}`, but no variable, function or import with that name exists at this point.",
    why: "It was never assigned, it was assigned in another scope, it is defined later in the file, or it is misspelled.",
    fix: "Assign or import `{1}` before this line. Python runs top to bottom; inside functions, remember that assigning to a name makes it local unless you declare `global {1}` / `nonlocal {1}`.",
  }),

  entry('py.unbound-local', /UnboundLocalError: local variable '([^']+)' referenced before assignment/, {
    title: "Local variable '{1}' is used before it gets a value",
    plain: "A function uses `{1}` before assigning it, and because it assigns `{1}` somewhere later, Python treats it as local for the whole function.",
    why: "The assignment is in a branch that didn't run, or the name was meant to refer to an outer variable but gets shadowed.",
    fix: "Assign `{1}` before using it, give it a default at the top of the function, or declare `global {1}` / `nonlocal {1}` if you meant the outer one.",
  }),

  entry('py.unsupported-operand', /TypeError: unsupported operand type\(s\) for ([^:]+): '([^']+)' and '([^']+)'/, {
    title: "Can't use {1} on {2} and {3}",
    plain: "The `{1}` operator received a `{2}` and a `{3}`, and Python has no rule for combining those types.",
    why: "One operand isn't the type you expected. A classic: `input()` returns a string, so `age + 1` fails.",
    fix: "Convert one side (`int(value)`, `str(value)`, `float(value)`) and check the types with `print(type(x))` right before the line.",
  }),

  entry('py.not-callable', /'([^']+)' object is not callable/, {
    title: "'{1}' is not something you can call",
    plain: "You put `()` after a value of type `{1}`, but only functions and classes can be called.",
    why: "A variable holding a non-function got called. Often a name was overwritten (for example a list named `list`), or you wrote `obj.method` instead of `obj.method()` somewhere else, or the property is a value, not a method.",
    fix: "Print the value and its type to see what `{1}` really is, then remove the `()` if you meant the value, or call the actual function/method.",
  }),

  entry('py.concat-str', /can only concatenate str \(not "([^"]+)"\) to str/, {
    title: "Can't join text and a {1} with '+'",
    plain: "One side of `+` is a string and the other is a `{1}`; Python doesn't convert automatically.",
    why: "Usually a number coming from `input()`, a calculation, or JSON being added to text.",
    fix: "Wrap it: `str(value)` or an f-string (`f\"text {value}\"`). Convert to a number instead if you meant arithmetic.",
  }),

  entry('py.int-literal', /invalid literal for int\(\) with base 10: '([^']*)'/, {
    title: "Can't convert '{1}' to an integer",
    plain: "`int()` was given the text `{1}`, which is not a valid whole number.",
    why: "The input is empty, contains letters, decimals, or spaces (for example `'3.5'` or `'abc'`).",
    fix: "Validate or clean the value first: `value.strip()` for whitespace, `float(value)` if decimals are allowed, or catch the error with `try/except ValueError` and ask the user again.",
  }),

  entry('py.attribute-error', /'([^']+)' object has no attribute '([^']+)'/, {
    title: "'{1}' has no attribute '{2}'",
    plain: "You used `.{2}` on an object of type `{1}`, but that attribute or method doesn't exist.",
    why: "Typo in the name, wrong object type (a `dict` where you expected an object, or a value that is actually `None`), or the attribute belongs to a different class.",
    fix: "Check the spelling, inspect what's available with `dir(obj)`, and confirm the object is really a `{1}`. If it's `NoneType`, something earlier returned `None`.",
  }),

  entry('py.index-error', /IndexError: (?:list|tuple|string) index out of range/, {
    title: "Index out of range",
    plain: "The code asked for an element at a position that doesn't exist in this list, tuple or string.",
    why: "Off-by-one, an empty result, or assuming a collection is longer than it is.",
    fix: "Check the length first (`if i < len(items)`), use slicing (`items[i:i+1]`) if absence is acceptable, or guard with `if items:`. Remember indexes start at 0 and the last index is `len(items) - 1`.",
  }),

  entry('py.key-error', /KeyError: '([^']+)'/, {
    title: "The key '{1}' isn't in the dictionary",
    plain: "The code looked up `'{1}'` in a dict (or similar mapping), but that key doesn't exist.",
    why: "Typo in the key, the data doesn't contain it, or it was deleted earlier.",
    fix: "Use `d.get('{1}')` with a default when absence is okay, check `if '{1}' in d` first, or fix the key name. For nested JSON, print the actual keys with `print(d.keys())`.",
  }),

  entry('py.zero-division', /ZeroDivisionError: (?:integer )?(?:division|modulo)(?: or modulo)? by zero/, {
    title: "Division by zero",
    plain: "Something was divided (or modulo'd) by zero, which is mathematically undefined.",
    why: "The denominator is 0 or an empty collection's length, often from user input or an empty result set.",
    fix: "Check the divisor before dividing: `if den != 0: result = num / den`. Decide what should happen otherwise (skip, default value, or error with a clear message).",
  }),

  entry('py.file-not-found', /FileNotFoundError: \[Errno 2\] No such file or directory: '([^']+)'/, {
    title: "The file '{1}' doesn't exist",
    plain: "The code tried to open `{1}`, but there is no file at that path.",
    why: "Wrong path, wrong working directory, a typo, or the file wasn't created yet.",
    fix: "Check the path and the current directory (`os.getcwd()`), use `pathlib.Path(__file__).parent` for files next to your script, and create or download `{1}` if it's supposed to exist.",
  }),

  entry('py.permission', /PermissionError: \[Errno 13\]/, {
    title: "Permission denied when touching a file",
    plain: "The operating system refused access to a file or directory.",
    why: "The file is read-only, owned by another user, or the process lacks rights for that location.",
    fix: "Check the file permissions, close the file if another program has it locked, or write to a location you own (e.g. your home directory). On Linux you may need `chmod`/`chown`.",
  }),

  entry('py.recursion', /RecursionError: maximum recursion depth exceeded/, {
    title: "Recursion never stopped",
    plain: "A function kept calling itself until Python hit its recursion limit.",
    why: "The base case is missing, never reached, or the input doesn't get smaller.",
    fix: "Make sure every recursive call moves toward a base case that returns without recursing. If the data is genuinely deep, convert the algorithm to a loop with an explicit stack.",
  }),

  entry('py.missing-arg', /missing (\d+) required positional argument/, {
    title: "A function call is missing an argument",
    plain: "The function expects more positional arguments than it received.",
    why: "A parameter was forgotten, or the function signature changed.",
    fix: "Pass all required arguments, or give the parameter a default value (`def f(x, y=None)`) if it's optional.",
  }),

  entry('py.json', /Expecting (?:value|property name).*line (\d+) column (\d+)/, {
    title: "Invalid JSON at line {1}, column {2}",
    plain: "The JSON parser hit something it can't understand at line `{1}`, column `{2}`.",
    why: "A trailing comma, single quotes instead of double quotes, a missing brace/bracket, or the file isn't JSON at all (maybe it's HTML or an empty file).",
    fix: "Open the file at that line and check the JSON. Validate it with `python -m json.tool file.json`, and remember JSON allows no trailing commas and no comments.",
  }),

  entry('py.dict-changed', /dictionary changed size during iteration/, {
    title: "A dict was modified while looping over it",
    plain: "The loop iterates a dict, and the loop body adds or removes keys.",
    why: "Python forbids changing a collection while iterating it directly.",
    fix: "Loop over a copy (`for k in list(d.keys())`) or collect changes and apply them after the loop (`d = {k: v for k, v in d.items() if ...}`).",
  }),

  entry('py.unpack-too-many', /too many values to unpack/, {
    title: "Too many values to unpack",
    plain: "The assignment expects fewer values than the collection actually contains.",
    why: "`a, b = ...` received more than two elements.",
    fix: "Match the number of names to the values, or use a star: `a, *rest = values`.",
  }),

  entry('py.unpack-not-enough', /not enough values to unpack \(expected (\d+), got (\d+)\)/, {
    title: "Expected {1} values but got {2}",
    plain: "Unpacking needs `{1}` values, but the object only produced `{2}`.",
    why: "The collection is shorter than the number of names, e.g. splitting a string that has fewer parts.",
    fix: "Check the object's length before unpacking, or unpack fewer names and index the rest.",
  }),

  entry('py.not-subscriptable', /'([^']+)' object is not subscriptable/, {
    title: "'{1}' can't be indexed with []",
    plain: "The code used `value[...]` on a `{1}`, but that type doesn't support indexing.",
    why: "You expected a list/dict/string but got an int, None, or another non-indexable type.",
    fix: "Check the type before indexing. If it's `None`, find out why the earlier value is missing; if it's a number, remove the `[...]`.",
  }),

  entry('py.not-iterable', /'([^']+)' object is not iterable/, {
    title: "'{1}' can't be looped over",
    plain: "A `for` loop or unpacking expected an iterable, but got a `{1}`.",
    why: "Iterating a number, None, or a non-collection object.",
    fix: "Wrap it (`[value]`), convert it (`str(n)` iterates digits), or fix what produced the value so it returns a list/tuple/dict.",
  }),

  entry('py.flake8-unused-import', /'([^']+)' imported but unused/, {
    title: "Import '{1}' is unused",
    plain: "`{1}` is imported but never used in this file.",
    why: "Leftover import after a refactor.",
    fix: "Remove the import line (or use it). Some tools auto-remove it with 'Organize Imports'.",
  }),

  entry('py.line-too-long', /line too long \((\d+) > (\d+)\)/, {
    title: "Line is too long ({1} > {2} characters)",
    plain: "This line has `{1}` characters, over the limit of `{2}`.",
    why: "Long expressions, URLs, or deeply nested calls.",
    fix: "Break the line with parentheses or a trailing backslash, shorten variable names, or raise the limit in your linter config if the project prefers longer lines.",
  }),

  entry('py.mypy-assignment', /Incompatible types in assignment \(expression has type "([^"]+)", variable has type "([^"]+)"\)/, {
    title: "Assigning a {1} to a variable typed {2}",
    plain: "The type checker says the value is `{1}` but the variable is annotated as `{2}`.",
    why: "The annotation is outdated or wrong, or the value is a different type than intended.",
    fix: "Convert the value to `{2}`, or fix the annotation to `{1}` if that's the truth.",
  }),

  entry('py.never-closed', /'([()\[\]{}])' was never closed/, {
    title: "A '{1}' is opened but never closed",
    plain: "There is an opening `{1}` somewhere without its matching closing pair.",
    why: "Missing closing bracket or quote on that line, or it spans more lines than you think.",
    fix: "Find the matching pair (editors highlight matching brackets) and close it. The error's line is usually where the opener is.",
  }),

  entry('py.unmatched', /unmatched '([()\[\]{}])'/, {
    title: "A '{1}' has no matching partner",
    plain: "A closing `{1}` appears without a corresponding opener.",
    why: "An extra bracket, or one was deleted earlier.",
    fix: "Remove the extra `{1}` or add the missing opener. Let the editor's bracket matching guide you.",
  }),

  entry('py.syntax-invalid', /SyntaxError: invalid syntax/, {
    title: "Python can't parse this line",
    plain: "The syntax is invalid somewhere near the reported line.",
    why: "A missing colon, parenthesis, quote or comma; a reserved word used as a name; or an unfinished expression on the previous line.",
    fix: "Look at the reported line and the one before it. Check that all brackets and quotes are closed and that `if`/`for`/`def` lines end with `:`.",
  }),

  // ===========================================================================
  // Java
  // ===========================================================================
  entry('java.npe-helpful', /Cannot invoke "([^"]+)" because "?([^"]+)"? is null/, {
    title: "'{2}' is null when calling {1}",
    plain: "The code called `{1}` on `{2}`, but `{2}` is `null`.",
    why: "A method returned `null`, a field was never set, or a lookup missed.",
    fix: "Find where `{2}` is assigned and check for `null` before calling it. Return an empty object/collection instead of `null` where possible, or use `Optional`.",
  }, { languages: ['java'] }),

  entry('java.npe', /NullPointerException/, {
    title: "NullPointerException: something is null",
    plain: "The code used a reference that is `null` (calling a method, reading a field, indexing an array…).",
    why: "An object was never created, a method returned `null`, or a field wasn't initialized.",
    fix: "Read the stack trace: the first line that belongs to your code is where the `null` was used. Add a null check or ensure the object is created before use.",
  }, { languages: ['java'] }),

  entry('java.cannot-find-symbol-detail', /cannot find symbol[\s\S]*?symbol:\s*(?:variable|method|class|constructor|enum|interface)\s+(.+?)(?: location:|$)/, {
    title: "'{1}' can't be found",
    plain: "The compiler can't resolve `{1}`.",
    why: "A typo, a missing import, the symbol is private/in another package, or the dependency isn't on the classpath.",
    fix: "Check the spelling and the import statements. If it's from a library, make sure the dependency is in your build file. If it's your own class, check the package declaration matches the folder.",
  }, { languages: ['java'] }),

  entry('java.cannot-find-symbol', /cannot find symbol/, {
    title: "The compiler can't find a symbol",
    plain: "Something referenced in the code doesn't exist from the compiler's point of view.",
    why: "Typo, missing import, wrong classpath, or the declaration is in a different scope.",
    fix: "Check the symbol's spelling, add the import (Ctrl+Space on the red name often suggests it), and rebuild if a dependency changed.",
  }, { languages: ['java'] }),

  entry('java.incompatible-types', /incompatible types: ([\w$.<>\[\], ]+) cannot be converted to ([\w$.<>\[\], ]+)/, {
    title: "Can't convert {1} to {2}",
    plain: "A value of type `{1}` is used where Java requires `{2}`.",
    why: "Wrong variable type, missing cast, or an API change.",
    fix: "Convert explicitly if it's safe (e.g. `String.valueOf(x)`, a cast), or fix the type you declared. For primitives, watch for narrowing (`long` → `int` needs a cast and may lose data).",
  }),

  entry('java.array-oob', /ArrayIndexOutOfBoundsException(?:: Index (\d+))?/, {
    title: "Array index out of bounds",
    plain: "The code accessed an array position that doesn't exist.",
    why: "Off-by-one, empty array, or an index from another collection with a different length.",
    fix: "Check `0 <= index && index < array.length` before accessing. Remember the last valid index is `length - 1`.",
  }),

  entry('java.string-oob', /StringIndexOutOfBoundsException/, {
    title: "String index out of bounds",
    plain: "A substring/charAt index is outside this string's length.",
    why: "Using an index from a different string, or `substring(start, end)` with `end > length`.",
    fix: "Check `str.length()` first and clamp the indexes. `substring`'s end index is exclusive.",
  }),

  entry('java.class-not-found', /ClassNotFoundException: ([\w.$]+)/, {
    title: "Class '{1}' isn't on the classpath",
    plain: "The code tried to load `{1}`, but the runtime couldn't find it.",
    why: "A dependency is missing, the class name is misspelled, or the jar isn't included in the deployed artifact.",
    fix: "Add the library to your dependencies, check the fully qualified name, and make sure it's packaged into the jar/war you run (`mvn dependency:tree` / Gradle's dependencies task help).",
  }),

  entry('java.package-not-exist', /package ([\w.]+) does not exist/, {
    title: "The package '{1}' doesn't exist",
    plain: "An `import` references `{1}`, but the compiler can't find that package.",
    why: "The dependency is missing from the build file, or the import is misspelled.",
    fix: "Add the dependency that provides `{1}` (check Maven Central / your build file), or remove the unused import.",
  }),

  entry('java.unreported-exception', /unreported exception ([\w.$]+); must be caught or declared/, {
    title: "Checked exception '{1}' isn't handled",
    plain: "The code calls something that can throw `{1}`, which must be caught or declared.",
    why: "Java requires handling checked exceptions explicitly.",
    fix: "Wrap the call in `try/catch`, or add `throws {1}` to your method signature. Don't swallow it silently: log or recover meaningfully.",
  }),

  entry('java.uninitialized', /variable ([\w]+) might not have been initialized/, {
    title: "Local variable '{1}' might be uninitialized",
    plain: "The compiler can't prove `{1}` has a value on every path before it's used.",
    why: "It's assigned only inside some branches (or a loop that might not run).",
    fix: "Give it an initial value (`int x = 0;`), or assign it in every branch including `else`.",
  }),

  entry('java.missing-return', /missing return statement/, {
    title: "A non-void method can end without returning",
    plain: "Some path through the method reaches the end without `return`.",
    why: "A branch is missing a return, or the return is inside an `if` without an `else`.",
    fix: "Add the missing `return` for every path, or add a final `return`/`throw` at the end of the method.",
  }),

  entry('java.override', /method does not override or implement a method from a supertype/, {
    title: "@Override doesn't match anything",
    plain: "A method is annotated `@Override`, but no parent class or interface declares it.",
    why: "Typo in the method name, wrong parameter types, or the parent class changed.",
    fix: "Check the exact signature (name, parameters, return type) against the parent. Remove `@Override` if it's a new method.",
  }),

  entry('java.stack-overflow', /StackOverflowError/, {
    title: "StackOverflowError: recursion never stopped",
    plain: "Calls nested endlessly until the stack ran out of space.",
    why: "A recursive method is missing its base case, or two methods call each other forever.",
    fix: "Add or fix the base case, make sure each call gets closer to it, and check for accidental self-calls (e.g. a setter calling itself).",
  }),

  entry('java.concurrent-mod', /ConcurrentModificationException/, {
    title: "A collection was changed while iterating it",
    plain: "The code modified a list/map inside a loop over the same collection.",
    why: "Removing/adding elements during a for-each loop.",
    fix: "Use an explicit `Iterator` and `iterator.remove()`, remove via `collection.removeIf(...)`, or iterate over a copy.",
  }),

  entry('java.number-format', /NumberFormatException: (?:For input string: )?"([^"]*)"/, {
    title: "Can't parse '{1}' as a number",
    plain: "`Integer.parseInt` (or similar) got the text `{1}`, which isn't a valid number.",
    why: "The input isn't numeric, has spaces, a decimal point, or is empty.",
    fix: "Validate/trim the input first, use `Double.parseDouble` if decimals are expected, and catch the exception to show a friendly message.",
  }),

  entry('java.eof', /reached end of file while parsing/, {
    title: "The file ends before the code is complete",
    plain: "A `{` or `(` was opened and never closed, so the compiler hit the end of the file mid-block.",
    why: "Missing closing brace/paren, or an unfinished method at the end.",
    fix: "Check the end of the file and matching brackets. Formatting the file often makes the imbalance obvious.",
  }),

  // ===========================================================================
  // C / C++
  // ===========================================================================
  entry('cpp.undeclared-scope', /'([^']+)' was not declared in this scope/, {
    title: "'{1}' isn't declared in this scope",
    plain: "The compiler doesn't know `{1}` here.",
    why: "Missing declaration, missing include, typo, or it's declared in another namespace/scope.",
    fix: "Include the right header, qualify the name (`std::{1}`, `ns::{1}`), declare it before use, or fix the spelling.",
  }),

  entry('cpp.undeclared-identifier', /use of undeclared identifier '([^']+)'/, {
    title: "'{1}' is undeclared",
    plain: "Clang doesn't know `{1}` at this point.",
    why: "Typo, missing `#include`, or the name lives in another namespace.",
    fix: "Check spelling, add the header that declares `{1}`, or qualify it with its namespace.",
  }),

  entry('cpp.undefined-reference', /undefined reference to [`']([^`']+)/, {
    title: "Linker can't find the definition of '{1}'",
    plain: "`{1}` is declared and used, but the linker found no implementation to attach it to.",
    why: "The function is declared but never defined, its source file isn't part of the build, or a required library isn't linked.",
    fix: "Implement `{1}`, add the .cpp file that defines it to your build, or link the library (`-l<name>` in gcc/clang, or add it in CMake `target_link_libraries`). Check for a typo between declaration and definition (including `const` and namespace).",
  }),

  entry('cpp.no-matching-function', /no matching function for call to '([^']+)'/, {
    title: "No overload of '{1}' accepts these arguments",
    plain: "A call to `{1}` doesn't match any declared overload.",
    why: "Wrong number or types of arguments, missing implicit conversion, or the right header isn't included.",
    fix: "Check the arguments against the declarations (hover in the editor), include the header that declares the overload, or convert the arguments explicitly.",
  }),

  entry('cpp.missing-header', /fatal error: ([^:]+): No such file or directory/, {
    title: "Header '{1}' can't be found",
    plain: "`#include` asked for `{1}`, but the preprocessor can't locate it.",
    why: "The library isn't installed, the include path is wrong, or it's a system header with the wrong name.",
    fix: "Install the development package that provides it (e.g. `libssl-dev`, `libcurl4-openssl-dev`), add its include directory with `-I/path/to/include` or CMake's `target_include_directories`, and check the spelling and angle vs. quote brackets (<...> for system/installed headers, \"...\" for your own files).",
  }),

  entry('cpp.invalid-conversion', /invalid conversion from '([^']+)' to '([^']+)'/, {
    title: "Can't convert {1} to {2}",
    plain: "An expression of type `{1}` is used where `{2}` is required, and no implicit conversion exists.",
    why: "Wrong type passed, missing cast, or const-correctness issue (`const char*` to `char*`).",
    fix: "Use an explicit cast if it's safe (`static_cast<{2}>(value)`), or fix the source of the value. Never cast away `const` unless the API lies.",
  }),

  entry('cpp.multiple-definition', /multiple definition of [`']([^`']+)/, {
    title: "'{1}' is defined in more than one place",
    plain: "The linker found two definitions of `{1}`.",
    why: "A function/variable defined in a header included by multiple .cpp files, or the same source compiled twice.",
    fix: "Mark header definitions `inline` (or put declarations in headers and definitions in one .cpp), use `static`/anonymous namespaces for internal helpers, and check your build doesn't list the same file twice.",
  }),

  entry('cpp.implicit-declaration', /implicit declaration of function '([^']+)'/, {
    title: "Function '{1}' is used without a declaration",
    plain: "The compiler found a call to `{1}` but no prototype, so it guesses the signature (dangerous in C).",
    why: "Missing `#include` or prototype before the call.",
    fix: "Include the header that declares `{1}`, or add its prototype before use. In C++ this is often an error rather than a warning.",
  }),

  entry('cpp.segfault', /Segmentation fault/, {
    title: "Segmentation fault: invalid memory access",
    plain: "The program accessed memory it doesn't own and the OS killed it.",
    why: "Null/dangling pointer, out-of-bounds array access, use after free, or unbounded recursion.",
    fix: "Compile with AddressSanitizer (`g++ -fsanitize=address -g`) and rerun: it points at the exact line. Check pointers for `nullptr` and indexes against sizes.",
  }),

  entry('cpp.double-free', /double free or corruption/, {
    title: "Memory was freed twice (heap corruption)",
    plain: "The allocator detected an invalid free: the same memory was freed twice, or something wrote past its bounds.",
    why: "Manual memory management bug: double `delete`/`free`, use-after-free, or buffer overflow.",
    fix: "Run with AddressSanitizer (`-fsanitize=address`) for a precise report. Prefer `std::vector`, `std::string` and smart pointers over raw new/delete.",
  }),

  entry('cpp.does-not-name-type', /([\w:<>]+) does not name a type/, {
    title: "'{1}' is not a type",
    plain: "The compiler expected a type at this position, but `{1}` isn't one (or isn't known here).",
    why: "Missing include, typo, missing `typename` before a dependent type, or a semicolon issue on the previous line.",
    fix: "Include the defining header, check the spelling and namespace, and in templates write `typename T::value_type`. Also check the previous line for a missing `;`.",
  }),

  entry('cpp.primary-expression', /expected primary-expression before '([^']+)' token/, {
    title: "Unexpected '{1}' where an expression should be",
    plain: "The parser hit `{1}` while expecting a value.",
    why: "Usually a missing operand, an extra operator, or a typo in an expression.",
    fix: "Look right before `{1}`: complete the expression, remove the stray symbol, or check the macro that expanded there.",
  }),

  entry('cpp.too-few-args', /too few arguments to function/, {
    title: "A function call is missing arguments",
    plain: "The function requires more arguments than were passed.",
    why: "A parameter was forgotten or the signature changed.",
    fix: "Pass all required arguments, or give defaults in the declaration if they're optional.",
  }),

  entry('cpp.nonvoid-return', /control reaches end of non-void function/, {
    title: "A value-returning function can end without returning",
    plain: "Some path through this function reaches the end without a `return`, but its return type isn't `void`.",
    why: "A branch lacks a return, or the compiler can't see that all paths are covered.",
    fix: "Return a value on every path, or add a final `return` / `throw` at the end. Enable warnings to catch this early.",
  }),

  entry('cpp.unused-variable', /unused variable '([^']+)'/, {
    title: "Variable '{1}' is never used",
    plain: "`{1}` is declared but never read.",
    why: "Leftover from refactoring.",
    fix: "Remove it, or cast to void / mark `[[maybe_unused]]` if it's intentionally unused. It's a warning, not an error.",
  }),

  // ===========================================================================
  // C#
  // ===========================================================================
  entry('cs.name-missing', /The name '([^']+)' does not exist in the current context/, {
    title: "'{1}' doesn't exist in this context",
    plain: "The compiler can't resolve `{1}` here.",
    why: "Typo, missing `using`, wrong scope, or the project reference is missing.",
    fix: "Check the spelling, add the missing `using` directive, or qualify it with its namespace. If it's from another project, add a project reference.",
  }),

  entry('cs.implicit-convert', /Cannot implicitly convert type '([^']+)' to '([^']+)'/, {
    title: "Can't implicitly convert {1} to {2}",
    plain: "A `{1}` is used where a `{2}` is required, and C# won't convert it automatically.",
    why: "Different types on the two sides of an assignment or argument.",
    fix: "Convert explicitly when it's safe (`(int)value`, `int.Parse(...)`, `.ToString()`), or fix the types so they match.",
  }),

  entry('cs.no-definition', /'([^']+)' does not contain a definition for '([^']+)'/, {
    title: "'{1}' has no member '{2}'",
    plain: "You used `.{2}` on `{1}`, but it doesn't exist (or isn't accessible).",
    why: "Typo, wrong type, missing `using`, or the member is private/internal.",
    fix: "Check the spelling and the type. If it's an extension method, add the `using` for its namespace. Check accessibility (`public` vs `private`).",
  }),

  entry('cs.type-not-found', /The type or namespace name '([^']+)' could not be found/, {
    title: "Type or namespace '{1}' can't be found",
    plain: "The compiler doesn't know `{1}`.",
    why: "Missing `using`, missing NuGet package or project reference, or a typo.",
    fix: "Add the `using` directive, install the package (`dotnet add package ...`), add the project reference, or fix the spelling.",
  }),

  entry('cs.null-ref', /Object reference not set to an instance of an object/, {
    title: "NullReferenceException: something is null",
    plain: "A member was accessed on an object that is `null`.",
    why: "A method returned null, a field wasn't initialized, or a lookup failed.",
    fix: "Find the line in the stack trace that belongs to your code, then guard it (`if (obj != null)`) or use `obj?.Member`. Consider nullable reference types to let the compiler help you.",
  }),

  entry('cs.index-oob', /Index was outside the bounds of the array/, {
    title: "Array index out of bounds",
    plain: "An array (or list) position was accessed that doesn't exist.",
    why: "Off-by-one, empty collection, or an index from another source.",
    fix: "Check `0 <= i && i < array.Length` first. Remember the last valid index is `Length - 1`.",
  }),

  entry('cs.missing-param', /No argument given that corresponds to the required parameter '([^']+)'/, {
    title: "Missing argument '{1}'",
    plain: "A required parameter has no value in this call.",
    why: "An argument was forgotten, or the signature changed.",
    fix: "Pass `{1}`, or make it optional in the declaration (`type {1} = default`).",
  }),

  entry('cs.non-static', /An object reference is required for the non-static field, method, or property '([^']+)'/, {
    title: "'{1}' needs an instance",
    plain: "You used an instance member as if it were static.",
    why: "Calling `Member` instead of `instance.Member`.",
    fix: "Create an instance and call it on that, or make the member `static` if it doesn't need instance state.",
  }),

  entry('cs.unassigned', /Use of unassigned local variable '([^']+)'/, {
    title: "Local variable '{1}' is used before assignment",
    plain: "The compiler can't prove `{1}` has a value on every path.",
    why: "It's assigned only in some branches.",
    fix: "Initialize it at declaration, or assign it in every branch including `else`.",
  }),

  // ===========================================================================
  // Rust
  // ===========================================================================
  entry('rust.mismatched-types-detail', /mismatched types[\s\S]*?expected `([^`]+)`, found `([^`]+)`/, {
    title: "Type mismatch: expected {1}, found {2}",
    plain: "An expression has type `{2}` where Rust expects `{1}`.",
    why: "Wrong value passed, missing conversion, or the function signature says something different than you assumed.",
    fix: "Convert the value (`.into()`, `as`, parsing) or fix the expected type. The error usually points at the exact expression; the 'expected' type comes from the surrounding context.",
  }),

  entry('rust.mismatched-types', /mismatched types/, {
    title: "Type mismatch",
    plain: "Rust found a value whose type doesn't match what the surrounding code requires.",
    why: "Usually a missing conversion or a wrong function argument.",
    fix: "Read the expected/found types in the message and convert or fix accordingly.",
  }),

  entry('rust.cannot-find-scope', /cannot find (?:value|function|type|trait|macro|struct|enum) `([^`]+)` in this scope/, {
    title: "'{1}' isn't in scope",
    plain: "Rust can't find `{1}` at this point.",
    why: "Not imported, misspelled, defined in another module, or a missing dependency.",
    fix: "Import it (`use path::to::{1};`), check the spelling, or add the crate to `Cargo.toml`. The compiler often suggests the exact import: apply its suggestion.",
  }),

  entry('rust.borrow-mut-immut', /cannot borrow `([^`]+)` as mutable because it is also borrowed as immutable/, {
    title: "Can't mutate '{1}' while it's borrowed immutably",
    plain: "Rust's borrow rules: `{1}` has an active shared borrow, so it can't also be borrowed mutably.",
    why: "A reference (often held longer than you think) is still alive when the mutation happens.",
    fix: "Shorten the lifetime of the immutable borrow: clone the needed value, scope the borrow in `{ ... }`, or restructure so reads finish before the write.",
  }),

  entry('rust.borrow-mut-twice', /cannot borrow `([^`]+)` as mutable more than once/, {
    title: "Two mutable borrows of '{1}' at the same time",
    plain: "Only one mutable reference to a value may exist at a time, and `{1}` already has one.",
    why: "Two `&mut` references overlap in scope.",
    fix: "Use one borrow at a time, re-borrow through a function, or use interior mutability (`RefCell`, `Mutex`) if you truly need shared mutation.",
  }),

  entry('rust.moved-value', /use of moved value: `([^`]+)`/, {
    title: "Value '{1}' was moved",
    plain: "`{1}` was moved into something else (a function, a field), and the old binding can't be used anymore.",
    why: "Ownership was transferred by an assignment or call.",
    fix: "Clone it (`.clone()`) if you need a copy, pass a reference (`&{1}`) instead of moving it, or restructure so the value is used only once.",
  }),

  entry('rust.unresolved-import', /unresolved import `([^`]+)`/, {
    title: "Import '{1}' can't be resolved",
    plain: "The `use` path `{1}` doesn't exist.",
    why: "Typo, module not public, crate not in `Cargo.toml`, or the item moved.",
    fix: "Check the path and the crate's docs, add the dependency to `Cargo.toml`, or use the compiler's suggested replacement.",
  }),

  entry('rust.trait-bound', /trait bound `([^`]+)` is not satisfied/, {
    title: "Trait bound '{1}' isn't satisfied",
    plain: "A generic type doesn't implement the trait the code requires (`{1}`).",
    why: "The type lacks that trait, or it's missing a `#[derive(...)]` / manual impl.",
    fix: "Implement or derive the trait for your type, or pass a type that already implements it. The error's notes often say exactly which type is missing which trait.",
  }),

  entry('rust.missing-lifetime', /missing lifetime specifier/, {
    title: "A lifetime is needed here",
    plain: "The compiler can't tell how long a reference returned from this function lives.",
    why: "Multiple input references, so the output's lifetime is ambiguous.",
    fix: "Add a lifetime: `fn f<'a>(x: &'a str) -> &'a str` (or `&'_`/elided forms). If the function returns a reference derived from one input, name that input's lifetime.",
  }),

  entry('rust.unused-variable', /unused variable: `([^`]+)`/, {
    title: "Variable '{1}' is never used",
    plain: "`{1}` is bound but never read.",
    why: "Leftover from refactoring, or intended to be used later.",
    fix: "Remove it, prefix with `_` (`_{1}`) if intentionally unused, or use it. It's a warning, not an error.",
  }),

  entry('rust.arg-count', /this function takes (\d+) arguments? but (\d+) arguments? (?:was|were) supplied/, {
    title: "Wrong number of arguments ({2} instead of {1})",
    plain: "The function expects `{1}` argument(s) but got `{2}`.",
    why: "Forgotten or extra argument.",
    fix: "Match the function's signature; the compiler underlines the call with the expected count.",
  }),

  entry('rust.undeclared-crate', /failed to resolve: use of undeclared crate or module `([^`]+)`/, {
    title: "Crate or module '{1}' isn't declared",
    plain: "The code uses `{1}`, but it isn't a dependency or a module of this crate.",
    why: "Missing `Cargo.toml` dependency, or missing `mod {1};`.",
    fix: "Add the crate to `Cargo.toml` (`cargo add {1}`) and import it, or declare the local module with `mod {1};`.",
  }),

  // ===========================================================================
  // Go
  // ===========================================================================
  entry('go.undefined', /undefined: ([\w.]+)/, {
    title: "'{1}' is undefined",
    plain: "Go can't find `{1}`.",
    why: "Typo, missing import, wrong package, or it's defined in another file of a different package.",
    fix: "Fix the spelling, import the package that exports `{1}`, or define it. `go build` also points at the exact line.",
  }),

  entry('go.declared-not-used', /declared and not used:? ([\w]+)/, {
    title: "Variable '{1}' is declared but not used",
    plain: "Go rejects unused local variables.",
    why: "Leftover variable, or you meant to use it.",
    fix: "Use `{1}`, remove it, or replace it with `_` if you only need the side effect.",
  }),

  entry('go.cannot-use', /cannot use ([\w.]+) \(type ([\w.*\[\]]+)\) as type ([\w.*\[\]]+)/, {
    title: "Can't use {1} ({2}) as {3}",
    plain: "`{1}` has type `{2}`, but `{3}` is required here.",
    why: "Go has no implicit conversions between distinct types.",
    fix: "Convert explicitly (`{3}({1})`) if the types are compatible, or fix the value's type at its source.",
  }),

  entry('go.import-not-used', /imported and not used: "([^"]+)"/, {
    title: "Import '{1}' is not used",
    plain: "Go rejects imported packages that aren't referenced.",
    why: "Leftover import after refactoring.",
    fix: "Remove the import, or use it. A blank import `_ \"{1}\"` keeps it for side effects.",
  }),

  entry('go.no-module', /no required module provides package ([\w./-]+)/, {
    title: "No module provides package '{1}'",
    plain: "The import `{1}` isn't available in this module's dependencies.",
    why: "Missing `go get`, or not inside a module (`go.mod`).",
    fix: "Run `go get {1}` (or `go mod tidy`) and make sure you're in the module directory.",
  }),

  entry('go.missing-return', /missing return/, {
    title: "A function can end without returning",
    plain: "Some path reaches the end of a function that declares a return value.",
    why: "Not all branches return.",
    fix: "Add the missing return (or `panic`) on every path.",
  }),

  entry('go.assign-mismatch', /assignment mismatch: (\d+) variables? but (\d+) values?/, {
    title: "Assignment has {1} target(s) but {2} value(s)",
    plain: "The number of variables on the left doesn't match the values on the right.",
    why: "A function returns a different number of values than you unpack.",
    fix: "Match both sides, use `_` for unneeded values (`a, _ := f()`), or fix the function's returns.",
  }),

  entry('go.too-many-args', /too many arguments in call to ([\w.]+)/, {
    title: "Too many arguments for '{1}'",
    plain: "The call to `{1}` passes more arguments than the function accepts.",
    why: "Signature changed or an extra argument.",
    fix: "Remove the extra argument(s), or check the function's actual signature.",
  }),

  entry('go.not-enough-args', /not enough arguments in call to ([\w.]+)/, {
    title: "Not enough arguments for '{1}'",
    plain: "The call to `{1}` is missing arguments.",
    why: "A parameter was forgotten.",
    fix: "Pass all required arguments; hover the function to see its signature.",
  }),

  entry('go.mismatched-types', /invalid operation: .*\(mismatched types/, {
    title: "Operation on mismatched types",
    plain: "An operator or expression combined two incompatible types.",
    why: "Go doesn't convert automatically; e.g. `int` + `int64` is invalid.",
    fix: "Convert one side explicitly (`int64(x)`) so both have the same type.",
  }),

  entry('go.nil-pointer', /nil pointer dereference/, {
    title: "Nil pointer dereference",
    plain: "The code used a pointer that is `nil`.",
    why: "A struct field or function result was nil.",
    fix: "Check for `nil` before using it (`if p != nil { ... }`), and return errors instead of nil values where possible.",
  }),

  entry('go.deadlock', /all goroutines are asleep - deadlock!/, {
    title: "Deadlock: every goroutine is blocked",
    plain: "No goroutine can make progress; they're all waiting on each other.",
    why: "Channel send/receive with no partner, or mutexes locked in the wrong order.",
    fix: "Check channel sends without receivers (and vice versa), close channels when done, and lock mutexes in a consistent order.",
  }),

  // ===========================================================================
  // Ruby
  // ===========================================================================
  entry('rb.nil-method', /NoMethodError: undefined method ['`]([^'`]+)['`] for nil/, {
    title: "Calling '{1}' on nil",
    plain: "The code called `{1}` on `nil`.",
    why: "A lookup returned nil, or an object wasn't initialized.",
    fix: "Guard with `&.` (`obj&.{1}`) or check for nil first; find out why the object is nil (`puts obj.inspect`).",
  }),

  entry('rb.undefined-local', /undefined local variable or method ['`]([^'`]+)['`]/, {
    title: "'{1}' is undefined here",
    plain: "Ruby can't find a local variable or method named `{1}`.",
    why: "Typo, wrong scope, or missing require.",
    fix: "Check the spelling, define `{1}` before use, or require the file that defines it.",
  }),

  entry('rb.uninitialized-constant', /uninitialized constant ([\w:]+)/, {
    title: "Constant '{1}' isn't defined",
    plain: "Ruby can't find the class/module/constant `{1}`.",
    why: "Missing `require`, typo, or wrong namespace.",
    fix: "Add the correct `require` / `require_relative`, check the namespace, or install the gem that provides it.",
  }),

  entry('rb.load-error', /LoadError: cannot load such file -- ([\w./-]+)/, {
    title: "Can't load '{1}'",
    plain: "`require` asked for `{1}`, but Ruby couldn't find it.",
    why: "Gem not installed, path wrong, or bundler context differs.",
    fix: "Add the gem to the Gemfile and run `bundle install`, or fix the require path (use `require_relative` for local files).",
  }),

  entry('rb.unexpected-eof', /SyntaxError: unexpected end-of-input/, {
    title: "File ends before the code is complete",
    plain: "Ruby hit the end of the file while expecting more: a missing `end`, quote or bracket.",
    why: "An `if`/`do`/`def` block wasn't closed.",
    fix: "Check matching `end` keywords and brackets. Ruby 3 shows the expected token, which helps pinpoint it.",
  }),

  entry('rb.arg-count', /wrong number of arguments \(given (\d+), expected (\d+)\)/, {
    title: "Wrong number of arguments ({1} instead of {2})",
    plain: "A method expected `{2}` arguments but got `{1}`.",
    why: "Forgotten or extra argument.",
    fix: "Match the method's signature, or use keyword arguments with defaults.",
  }),

  entry('rb.gem-load', /Gem::LoadError/, {
    title: "A required gem isn't available",
    plain: "RubyGems couldn't activate a gem the code depends on.",
    why: "Not installed, wrong version, or the wrong Ruby via a version manager.",
    fix: "Run `bundle install` in the project, and check `bundle exec ruby ...` uses the right Ruby.",
  }),

  entry('rb.no-such-file', /No such file or directory @ rb_sysopen - ([\w./-]+)/, {
    title: "Can't open '{1}'",
    plain: "File.open tried to read `{1}` and it doesn't exist.",
    why: "Wrong path or working directory.",
    fix: "Check the path relative to where the process runs, and use `Rails.root` / `__dir__` for project-relative paths.",
  }),

  // ===========================================================================
  // PHP
  // ===========================================================================
  entry('php.parse-error', /syntax error, unexpected (.+?)(?: in |$)/, {
    title: "PHP can't parse this code",
    plain: "The parser hit something unexpected: `{1}`.",
    why: "Missing semicolon, bracket or quote; a typo; or an unfinished expression on the previous line.",
    fix: "Look at the reported line and the one before it. Close brackets and quotes, and remember PHP statements end with `;`.",
  }),

  entry('php.undefined-function', /Call to undefined function ([\w\\]+)\(\)/, {
    title: "Function '{1}()' isn't defined",
    plain: "The code calls `{1}()`, but PHP can't find it.",
    why: "Typo, missing `require`/`include`, missing extension, or wrong namespace.",
    fix: "Check the spelling, require the file that defines it, install the PHP extension, or prefix the namespace (`\\{1}()`). Composer users: run `composer install`.",
  }),

  entry('php.undefined-variable', /Undefined variable \$?([\w]+)/, {
    title: "Variable '${1}' isn't defined",
    plain: "`${1}` is used before it was assigned.",
    why: "Typo, wrong scope (globals aren't visible in functions), or the branch that assigns it didn't run.",
    fix: "Initialize it first (`${1} = null;`), pass it as a parameter, or fix the typo. In functions, use `global ${1}` or the `$GLOBALS` array if you really need a global.",
  }),

  entry('php.class-not-found', /Class ['"]([\w\\]+)['"] not found/, {
    title: "Class '{1}' isn't found",
    plain: "PHP tried to use `{1}` but it isn't loaded.",
    why: "Missing `require`, autoloader not set up, wrong namespace, or `composer install` wasn't run.",
    fix: "Check the namespace and `use` statement, run `composer dump-autoload`, or require the file that defines the class.",
  }),

  entry('php.too-few-args', /Too few arguments to function/, {
    title: "A function call is missing arguments",
    plain: "A required parameter was not passed.",
    why: "Forgotten argument or a changed signature.",
    fix: "Pass every required argument, or give defaults in the function declaration.",
  }),

  entry('php.array-offset-null', /Trying to access array offset on value of type null/, {
    title: "Indexing a null value",
    plain: "The code used `[...]` on `null`.",
    why: "A lookup returned null, or the array doesn't have the key.",
    fix: "Check the value before indexing (`isset($x['key'])`, `??`), and find out why it's null.",
  }),

  entry('php.uncaught', /Uncaught ([\w\\]+): (.+?)(?: in |$)/, {
    title: "Uncaught {1}",
    plain: "An exception of type `{1}` was thrown and nothing caught it: `{2}`.",
    why: "The failure wasn't handled, or the throw happened outside a try/catch.",
    fix: "Handle it where you can recover (`try/catch`), or let it bubble to a global handler that logs it. Read the exception message above for the real cause.",
  }),

  // ===========================================================================
  // SQL
  // ===========================================================================
  entry('sql.pg-syntax', /syntax error at or near "([^"]+)"/, {
    title: "SQL syntax error near '{1}'",
    plain: "The database parser didn't expect `{1}` at that point.",
    why: "Missing comma, quote, parenthesis or keyword; a reserved word used as a name; or the wrong clause order.",
    fix: "Look right before `{1}`: often a missing comma or an unclosed quote. Check the statement against the SQL docs for your database.",
  }),

  entry('sql.pg-column', /column "([^"]+)" does not exist/, {
    title: "Column '{1}' doesn't exist",
    plain: "The query references a column named `{1}` that isn't in any queried table.",
    why: "Typo, wrong table, missing alias, or the column is in a table you forgot to join.",
    fix: "Check the table schema (`\\d table_name` in psql), fix the spelling, or qualify it with the right table alias.",
  }),

  entry('sql.pg-relation', /relation "([^"]+)" does not exist/, {
    title: "Table '{1}' doesn't exist",
    plain: "The query references `{1}`, but no such table/view is visible.",
    why: "Typo, wrong schema (search path), or migrations weren't run.",
    fix: "List tables (`\\dt` in psql) and check the schema (`{1}` vs `public.{1}`). Run pending migrations if the table should exist.",
  }),

  entry('sql.pg-unique', /duplicate key value violates unique constraint "([^"]+)"/, {
    title: "Unique constraint '{1}' is violated",
    plain: "An insert/update tried to create a duplicate value for a unique key or index.",
    why: "The row already exists, or two writes happened concurrently.",
    fix: "Use `INSERT ... ON CONFLICT DO NOTHING/UPDATE`, check for the existing row first, or fix the data that should be unique.",
  }),

  entry('sql.pg-not-null', /null value in column "([^"]+)" of relation "([^"]+)" violates not-null constraint/, {
    title: "Column '{1}' can't be null",
    plain: "A write to `{2}` set `{1}` to null, but the column forbids it.",
    why: "A missing value in the insert, or a bug passing null.",
    fix: "Provide a value or a default for `{1}`, or (carefully) drop the NOT NULL constraint if null is genuinely valid.",
  }),

  entry('sql.sqlite-no-table', /no such table: ([\w.]+)/, {
    title: "SQLite has no table '{1}'",
    plain: "The query uses `{1}`, but it doesn't exist in this database file.",
    why: "Wrong database file, migrations not applied, or a typo.",
    fix: "Check you opened the right database file (`.tables` in the sqlite3 CLI) and applied migrations.",
  }),

  entry('sql.sqlite-near', /near "([^"]+)": syntax error/, {
    title: "SQLite syntax error near '{1}'",
    plain: "SQLite didn't expect `{1}` there.",
    why: "Missing comma/quote/parenthesis, or invalid clause order.",
    fix: "Check the token before `{1}` and compare with the SQLite syntax docs.",
  }),

  entry('sql.mysql-unknown-column', /Unknown column '([^']+)' in '([^']+)'/, {
    title: "MySQL doesn't know column '{1}'",
    plain: "`{1}` is referenced (in `{2}`) but doesn't exist.",
    why: "Typo, missing join, or the column belongs to another table.",
    fix: "Run `DESCRIBE table;` to see the real columns, fix the name or add the missing join.",
  }),

  entry('sql.mysql-syntax', /You have an error in your SQL syntax/, {
    title: "MySQL syntax error",
    plain: "MySQL couldn't parse the statement; the message shows the offending fragment.",
    why: "Missing comma/quote, reserved word as identifier, or wrong clause order.",
    fix: "Check the fragment right before the 'near' text in the message. Quote identifiers with backticks if they're reserved words.",
  }),

  entry('sql.fk-constraint', /foreign key constraint fails/, {
    title: "Foreign key constraint fails",
    plain: "A write would break a relationship: the referenced row doesn't exist, or a row still has children.",
    why: "Inserting a child with a missing parent, or deleting a parent that's still referenced.",
    fix: "Create the parent row first, or delete/update the children first (or use `ON DELETE CASCADE` if that's the intent). Check the constraint name in the message.",
  }),

  entry('sql.mysql-no-table', /Table '([^']+)' doesn't exist/, {
    title: "Table '{1}' doesn't exist",
    plain: "MySQL can't find that table in the selected database.",
    why: "Wrong database selected, typo, or migrations not run.",
    fix: "Check `USE database;` and `SHOW TABLES;`, then fix the name or run migrations.",
  }),

  // ===========================================================================
  // Shell
  // ===========================================================================
  entry('sh.command-not-found', /command not found: ([\w.-]+)/, {
    title: "'{1}' isn't a command",
    plain: "The shell tried to run `{1}` but no such executable is on `PATH`.",
    why: "Not installed, typo, or the tool is in a directory not on PATH.",
    fix: "Install it (or check the spelling). If it is installed, check `which {1}` and your `PATH`; maybe you need a new shell after installation.",
  }),

  entry('sh.command-not-found-bash', /([\w.-]+): command not found/, {
    title: "'{1}' isn't a command",
    plain: "The shell tried to run `{1}` but couldn't find an executable with that name.",
    why: "Not installed, typo, or not on PATH.",
    fix: "Install it or fix the spelling; check `which {1}` and your `PATH`.",
  }),

  entry('sh.no-such-file', /([\w./-]+): No such file or directory/, {
    title: "'{1}' doesn't exist",
    plain: "A command or script referenced `{1}`, but that path isn't there.",
    why: "Wrong path, wrong working directory, or the file was deleted.",
    fix: "Check the path with `ls`, use an absolute path or `cd` to the right directory first.",
  }),

  entry('sh.permission', /Permission denied/, {
    title: "Permission denied",
    plain: "The shell (or a program it ran) isn't allowed to access that file or port.",
    why: "The file isn't executable/readable, it's owned by another user, or a port below 1024 needs privileges.",
    fix: "Check with `ls -l`. Make a script executable with `chmod +x file`, or use `sudo` only when you understand what you're running.",
  }),

  entry('sh.unexpected-eof', /unexpected EOF while looking for matching/, {
    title: "A quote is opened but never closed",
    plain: "The shell reached the end of the script while looking for the matching quote.",
    why: "A missing `'` or `\"`.",
    fix: "Find the unmatched quote (editors with shell syntax highlighting help) and close it.",
  }),

  entry('sh.syntax-token', /syntax error near unexpected token/, {
    title: "Shell syntax error",
    plain: "The shell didn't expect that token: often a missing `then`/`fi`/`done`, an unescaped character, or a stray `(`.",
    why: "Bad quoting, missing keywords, or Windows line endings (`\\r`).",
    fix: "Check `if ...; then ...; fi` and `for ...; do ...; done` structure. If the script came from Windows, run `dos2unix script.sh`.",
  }),

  entry('sh.cd-not-found', /cd: no such file or directory: (.+)/, {
    title: "The directory '{1}' doesn't exist",
    plain: "`cd` was given a path that isn't a directory.",
    why: "Typo, wrong working directory, or the folder was removed.",
    fix: "List the parent directory with `ls` and fix the path.",
  }),

  // ===========================================================================
  // HTML / CSS
  // ===========================================================================
  entry('html.unclosed', /Tag must be paired|Unclosed tag|must be closed|missing end tag/i, {
    title: "An HTML tag isn't closed",
    plain: "An element was opened but never closed properly.",
    why: "A missing closing tag, or tags nested in the wrong order.",
    fix: "Close tags in the order they were opened (`<div><p></p></div>`). Void elements like `<img>` and `<br>` don't need a closing tag.",
  }),

  entry('html.mismatched', /Expected tag ([^ ]+) but found ([^ ]+)/, {
    title: "Expected </{1}> but found </{2}>",
    plain: "Tags are nested incorrectly: the parser expected to close `{1}` first.",
    why: "An inner tag is left open, or closing tags are in the wrong order.",
    fix: "Fix the nesting: close the innermost open tag first. Formatting the document can make this obvious.",
  }),

  entry('css.unknown-prop', /Unknown property:? '([^']+)'/, {
    title: "Unknown CSS property '{1}'",
    plain: "`{1}` isn't a CSS property the checker recognizes.",
    why: "Typo, vendor prefix missing, or a preprocessor variable used as a property.",
    fix: "Check the spelling against MDN. If it's a custom property, it must start with `--`.",
  }),

  entry('css.stylelint-unknown', /Unexpected unknown property "([^"]+)"/, {
    title: "Unknown CSS property '{1}'",
    plain: "Stylelint doesn't recognize `{1}`.",
    why: "Typo or a non-standard property.",
    fix: "Fix the spelling or configure the linter to accept it if it's intentional.",
  }),

  // ===========================================================================
  // JSON / YAML / XML
  // ===========================================================================
  entry('json.unexpected-token', /Unexpected token (.+?) in JSON at position (\d+)/, {
    title: "Invalid JSON near character {2}",
    plain: "The JSON parser hit `{1}` at position `{2}`.",
    why: "Trailing comma, single quotes, missing quotes around a key, or a value that isn't valid JSON.",
    fix: "Look at character `{2}`: JSON needs double quotes, no trailing commas and no comments. Validate with `python -m json.tool file.json` or `jq . file.json`.",
  }),

  entry('json.expected-property', /Expected property name or '}' in JSON at position (\d+)/, {
    title: "JSON expected a property name at character {1}",
    plain: "A key was expected, but something else was found at position `{1}`.",
    why: "Trailing comma before `}`, unquoted key, or a stray character.",
    fix: "Check around character `{1}`: quote keys with double quotes and remove trailing commas.",
  }),

  entry('json.expected-double-quote', /Expected double-quoted property name in JSON at position (\d+)/, {
    title: "JSON keys must use double quotes (character {1})",
    plain: "At position `{1}` the parser expected a double-quoted key.",
    why: "Single quotes or an unquoted key.",
    fix: "Replace single quotes with double quotes and quote every key.",
  }),

  entry('json.end', /Unexpected end of JSON input/, {
    title: "JSON ends too early",
    plain: "The parser reached the end of the text while a value, array or object was still open.",
    why: "Missing closing brace/bracket, or the response/file is empty or truncated.",
    fix: "Check the matching braces/brackets, and make sure the whole JSON was read (a network response may be cut off).",
  }),

  entry('yaml.mapping', /mapping values are not allowed in this context/, {
    title: "YAML: unexpected 'key: value' here",
    plain: "A mapping entry appears where YAML doesn't allow one, usually due to bad indentation or a missing dash.",
    why: "A colon inside an unquoted value, inconsistent indentation, or a list item missing `-`.",
    fix: "Quote values that contain `: `, align keys at the same indentation, and check the line above for an unclosed structure.",
  }),

  entry('yaml.expected-colon', /could not find expected ':'/, {
    title: "YAML expected a ':'",
    plain: "A line looks like a key but has no colon separating it from a value.",
    why: "Missing `:`, or a value containing an unquoted colon.",
    fix: "Add the missing colon or quote the value. Check the line reported and the one before it.",
  }),

  entry('yaml.tab', /found character '\\t' that cannot start any token|found a tab character that violates indentation/, {
    title: "YAML doesn't allow tabs for indentation",
    plain: "A tab character was found where YAML expects spaces.",
    why: "Tabs are used for indentation somewhere in the file.",
    fix: "Convert indentation to spaces (VS Code: 'Convert Indentation to Spaces'). YAML requires spaces for indentation.",
  }),

  entry('yaml.expected-key', /did not find expected key/, {
    title: "YAML expected a key",
    plain: "The parser expected a mapping key but found something else, usually because of indentation.",
    why: "Inconsistent indentation or a malformed block.",
    fix: "Align the keys and check the block's indentation against its parent.",
  }),

  entry('xml.mismatched', /mismatched tag/, {
    title: "XML tags don't match",
    plain: "An opening tag and its closing tag have different names, or are nested wrongly.",
    why: "Typo in a closing tag or wrong nesting order.",
    fix: "Make every `<tag>` end with `</tag>` in the correct order. Formatting the XML helps expose the imbalance.",
  }),

  entry('xml.entity', /The entity name must immediately follow the '&'/, {
    title: "Invalid XML entity",
    plain: "An `&` isn't followed by a valid entity name.",
    why: "A raw `&` in text (e.g. 'A & B') must be escaped.",
    fix: "Write `&amp;` instead of a bare `&`. Similarly use `&lt;`, `&gt;`, `&quot;`.",
  }),

  entry('xml.not-well-formed', /not well[- ]formed/i, {
    title: "XML isn't well-formed",
    plain: "The document breaks XML's structural rules (unclosed or mismatched tags, bad entities, multiple roots…).",
    why: "Usually a missing closing tag or an unescaped special character.",
    fix: "Fix mismatched tags, escape `<`, `>`, `&` in text, and ensure exactly one root element. An XML formatter will pinpoint many issues.",
  }),

  // ===========================================================================
  // Git
  // ===========================================================================
  entry('git.not-a-repo', /not a git repository/, {
    title: "This folder isn't a Git repository",
    plain: "The command needs to run inside a Git repository, but this directory (or a parent) has no `.git`.",
    why: "Wrong folder, or the repo was never initialized/cloned.",
    fix: "`cd` into the project, or run `git init` to create a repository here.",
  }),

  entry('git.merge-conflict', /CONFLICT \(content\): Merge conflict in (.+)/, {
    title: "Merge conflict in {1}",
    plain: "Both branches changed `{1}`, and Git needs you to choose the result.",
    why: "The same lines were edited in two branches (or in a stash/rebase).",
    fix: "Open `{1}`, resolve the `<<<<<<<` / `=======` / `>>>>>>>` markers, then `git add {1}` and continue (`git commit`, `git merge --continue`, or `git rebase --continue`). Or abort with `git merge --abort`.",
  }),

  entry('git.push-rejected', /failed to push some refs/, {
    title: "Push rejected",
    plain: "The remote has commits your local branch doesn't have.",
    why: "Someone else pushed first, or you amended/rebased history that was already pushed.",
    fix: "Pull first (`git pull --rebase`), resolve conflicts, then push. If you rewrote history intentionally, `git push --force-with-lease` (careful).",
  }),

  entry('git.unrelated', /refusing to merge unrelated histories/, {
    title: "Refusing to merge unrelated histories",
    plain: "The two repositories don't share a common commit, so Git thinks merging them is a mistake.",
    why: "A fresh `git init` with commits merged with a cloned repo, or re-created history.",
    fix: "If you're sure: `git pull origin main --allow-unrelated-histories`, resolve conflicts, commit. Otherwise check you're merging the right repo.",
  }),

  entry('git.local-changes', /Your local changes to the following files would be overwritten/, {
    title: "Uncommitted changes would be overwritten",
    plain: "A checkout/pull/merge wants to update files you have modified but not committed.",
    why: "Local edits overlap with incoming changes.",
    fix: "Commit your changes, stash them (`git stash`), or discard them (`git restore <file>`) if you don't need them. Then retry the command.",
  }),

  // ===========================================================================
  // Node.js / npm / runtime
  // ===========================================================================
  entry('node.eresolve', /ERESOLVE unable to resolve dependency tree/, {
    title: "npm can't resolve the dependency tree",
    plain: "Two packages require incompatible versions of the same dependency.",
    why: "Peer dependency conflicts, often after upgrading one package.",
    fix: "Try `npm install --legacy-peer-deps` as a stopgap, or (better) find the conflicting packages in the error output and align their versions. `npm ls <package>` shows who requires what.",
  }),

  entry('node.enoent', /ENOENT: no such file or directory, open '([^']+)'/, {
    title: "No such file: '{1}'",
    plain: "Node tried to open `{1}`, but it doesn't exist.",
    why: "Wrong path, wrong working directory, or a build step didn't produce the file.",
    fix: "Check the path and `process.cwd()`, create the file/directory if needed, or fix the path in the config/script.",
  }),

  entry('node.eaddrinuse', /EADDRINUSE/, {
    title: "Port already in use",
    plain: "A server tried to listen on a port that another process is already using.",
    why: "Another instance of the app (or another app) is running.",
    fix: "Stop the other process (`lsof -i :3000` then `kill <pid>`), or use a different port (`PORT=3001`).",
  }),

  entry('node.eacces', /EACCES: permission denied/, {
    title: "Permission denied",
    plain: "Node doesn't have permission for that file, directory or port.",
    why: "File owned by another user, or a privileged port (< 1024).",
    fix: "Fix file ownership/permissions, or use a port above 1024 instead of `sudo`.",
  }),

  entry('node.econnrefused', /ECONNREFUSED/, {
    title: "Connection refused",
    plain: "The program tried to connect to something that isn't accepting connections.",
    why: "The server/database isn't running, is on a different port, or the host is wrong.",
    fix: "Start the service, check the host/port in your config, and confirm with `curl http://host:port` or `nc -vz host port`.",
  }),

  entry('node.etimedout', /ETIMEDOUT/, {
    title: "Connection timed out",
    plain: "A network operation waited too long for a response.",
    why: "Server overloaded, network/firewall blocking, or wrong host.",
    fix: "Check connectivity (`ping`, `curl`), the service's health, and your timeout/retry settings.",
  }),

  entry('node.enospc', /ENOSPC/, {
    title: "No space left on device",
    plain: "A write failed because the disk (or inotify watchers) is full.",
    why: "Full disk, or too many file watchers in a big `node_modules`.",
    fix: "Free disk space (`df -h`, clear caches), or raise the watcher limit for VS Code's file watching if that's the cause.",
  }),

  // ===========================================================================
  // Docker
  // ===========================================================================
  entry('docker.daemon', /Cannot connect to the Docker daemon/, {
    title: "Docker daemon isn't reachable",
    plain: "The Docker CLI can't talk to the Docker engine.",
    why: "Docker Desktop/service isn't running, or your user lacks socket permissions.",
    fix: "Start Docker (`sudo systemctl start docker` on Linux, or open Docker Desktop), and check `docker info` works. For permission errors, add your user to the `docker` group and log back in.",
  }),

  entry('docker.port', /port is already allocated/, {
    title: "Container port is already in use",
    plain: "Docker couldn't bind a host port because another process (or container) has it.",
    why: "Another container or app is listening on the same port.",
    fix: "Stop the other process/container, or map a different host port: `-p 8081:80`.",
  }),

  // ===========================================================================
  // Generic, language-agnostic heuristics (kept last)
  // ===========================================================================
  entry('generic.expected-found', /expected (.+?), (?:but )?(?:found|got) (.+?)(?:[.;)]|$)/i, {
    title: "Expected {1}, got {2}",
    plain: "The tool expected `{1}` here, but the code produced `{2}`.",
    why: "A type, token or value doesn't match what the grammar or API requires.",
    fix: "Compare the expected and actual values: convert the value to the expected type, or fix the expression that produced `{2}`. The error usually points at the exact spot.",
  }),

  entry('generic.unexpected-token-quoted', /Unexpected token '([^']+)'/, {
    title: "Unexpected '{1}'",
    plain: "The parser hit `{1}` where it didn't expect it.",
    why: "A missing comma, bracket, quote or keyword just before it, or an extra character.",
    fix: "Look immediately before `{1}`: close what's open, remove what's extra. Many editors jump to the position if you click the error.",
  }),

  entry('generic.unexpected-token', /Unexpected token ([^\s,]+)/, {
    title: "Unexpected token '{1}'",
    plain: "The parser found `{1}` where it expected something else.",
    why: "Usually a syntax error just before the token: missing comma, bracket, quote or operator.",
    fix: "Check the code right before `{1}` for an unclosed bracket/string or a missing separator.",
  }),

  entry('generic.unexpected-end', /Unexpected end of (?:input|file)/, {
    title: "The code ends too early",
    plain: "The parser reached the end while something was still open.",
    why: "An unclosed bracket, quote, or block.",
    fix: "Check matching brackets/quotes and make sure every opened block is closed.",
  }),

  entry('generic.semicolon', /expected ';'|';' expected|missing ';'/i, {
    title: "A semicolon is missing",
    plain: "The parser expected `;` to end a statement.",
    why: "A forgotten semicolon at the end of the previous line, or a stray token.",
    fix: "Add `;` at the end of the statement before the reported position. Some languages (Go, Rust) rarely need it, so the error can also mean the previous line is malformed.",
  }),

  entry('generic.expected-token', /expected '([^']+)'/, {
    title: "Expected '{1}'",
    plain: "The parser expected `{1}` at this point.",
    why: "Something before this position is incomplete: a missing closing bracket, comma, keyword or operator.",
    fix: "Add `{1}` where indicated, or fix the construct right before it. The error position usually points just after the real problem.",
  }),

  entry('generic.unclosed', /unterminated (?:string|template|comment)|unclosed (?:string|tag|bracket|quote)/i, {
    title: "Something is opened but never closed",
    plain: "A string, comment or bracket starts and never ends.",
    why: "A missing quote or closing delimiter.",
    fix: "Close the string/comment/bracket. Watch for a quote inside a string that needs escaping.",
  }),

  entry('generic.file-not-found', /no such file or directory/i, {
    title: "File or folder not found",
    plain: "A file path in the command or code doesn't exist.",
    why: "Wrong path, wrong working directory, or the file wasn't created yet.",
    fix: "Check the path (spelling, case sensitivity on Linux), `cd` to the right directory, or create the file.",
  }),

  entry('generic.permission', /permission denied/i, {
    title: "Permission denied",
    plain: "The operation isn't allowed on that file, folder or resource.",
    why: "Wrong file owner/permissions, or a privileged operation.",
    fix: "Inspect with `ls -l`. Fix permissions (`chmod`, `chown`) or run the operation where you have rights. Avoid `sudo` unless necessary.",
  }),

  entry('generic.connection-refused', /connection refused/i, {
    title: "Connection refused",
    plain: "Nothing is accepting connections at that address.",
    why: "The service isn't running, or host/port is wrong.",
    fix: "Start the service and double-check the host and port in your configuration.",
  }),

  entry('generic.timeout', /timed out|timeout/i, {
    title: "The operation timed out",
    plain: "Something took too long and was aborted.",
    why: "Slow server, network issue, deadlock, or an operation that waits forever.",
    fix: "Check the service and network, increase the timeout if it's just slow, and look for blocking loops or deadlocks.",
  }),

  entry('generic.out-of-memory', /out of memory|heap limit|OOM|JavaScript heap/i, {
    title: "Out of memory",
    plain: "The process ran out of memory.",
    why: "Huge data in memory, an unbounded cache or array, or infinite accumulation in a loop.",
    fix: "Process data in chunks/streams, free references you no longer need, or raise the runtime's memory limit (e.g. `NODE_OPTIONS=--max-old-space-size=4096`). Profile to find the leak.",
  }),

  entry('generic.deprecated', /deprecated/i, {
    title: "Deprecated API",
    plain: "Something here is marked deprecated: it still works but will be removed eventually.",
    why: "The API was superseded by a newer one.",
    fix: "Check the message for the replacement and migrate when convenient. This is usually a warning, not an error.",
  }),

  entry('generic.syntax-error', /syntax error/i, {
    title: "Syntax error",
    plain: "The code doesn't follow the language's grammar somewhere near the reported position.",
    why: "A typo, missing punctuation, unclosed bracket/quote, or invalid keyword usage.",
    fix: "Check the reported line and the one before it for unclosed brackets, missing commas/colons, or a stray character.",
  }),

  entry('generic.invalid-syntax', /invalid syntax/i, {
    title: "Invalid syntax",
    plain: "The parser can't understand the code at the reported position.",
    why: "Typo, missing punctuation, or an unfinished expression from the previous line.",
    fix: "Look at the reported line and the one before it; fix brackets, quotes and keywords first.",
  }),
];

module.exports = { catalog };
