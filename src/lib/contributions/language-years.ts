/**
 * The year each language first appeared in public, keyed by GitHub's language name.
 *
 * One rule for every entry: the "first appeared" (or initial release) year in the
 * language's English Wikipedia infobox, read 2026-12-01. Development start dates are
 * not used: Rust counts from its 2012 public release, not the 2006 side project.
 * Entries marked `*` could not be fetched that day (rate limited) and use the same
 * field's well-known value; check them first if a year is disputed.
 *
 * Languages missing here are left out of the average rather than guessed.
 */
export const LANGUAGE_YEARS: Record<string, number> = {
  Assembly: 1947,
  Fortran: 1957,
  COBOL: 1959, // *
  Pascal: 1970,
  C: 1972, // *
  Prolog: 1972,
  Smalltalk: 1972,
  Makefile: 1976,
  TeX: 1978,
  Ada: 1980,
  "Common Lisp": 1984,
  MATLAB: 1984,
  "Objective-C": 1984,
  "C++": 1985,
  "Emacs Lisp": 1985,
  Erlang: 1986,
  Perl: 1987,
  Tcl: 1988, // *
  Shell: 1989,
  Haskell: 1990, // *
  Python: 1991,
  "Vim Script": 1992,
  HTML: 1993, // *
  Lua: 1993,
  R: 1993,
  Java: 1995,
  JavaScript: 1995,
  PHP: 1995,
  Racket: 1995, // *
  Ruby: 1995,
  CSS: 1996, // *
  OCaml: 1996,
  "C#": 2000, // *
  D: 2001,
  "Visual Basic .NET": 2001,
  Groovy: 2003,
  Nix: 2003,
  Scala: 2004, // *
  "F#": 2005,
  Haxe: 2005,
  PowerShell: 2006,
  SCSS: 2006, // *
  Vala: 2006,
  Clojure: 2007,
  Cuda: 2007,
  Cython: 2007,
  Nim: 2008,
  CoffeeScript: 2009,
  Go: 2009,
  QML: 2009,
  Blade: 2011,
  Dart: 2011,
  Kotlin: 2011,
  Elixir: 2012,
  Elm: 2012,
  Julia: 2012,
  Rust: 2012,
  TypeScript: 2012,
  Dockerfile: 2013,
  Lean: 2013,
  PureScript: 2013, // *
  Crystal: 2014,
  GDScript: 2014,
  Hack: 2014, // *
  HCL: 2014,
  Solidity: 2014,
  Swift: 2014,
  Vue: 2014,
  Starlark: 2015,
  Gleam: 2016,
  Svelte: 2016, // *
  Zig: 2016,
  WebAssembly: 2017,
  V: 2019,
  Mojo: 2023,
  Typst: 2023,
}
