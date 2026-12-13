/*
 * Copyright 2014-2017 by
 *  Jim Fowler <kisonecat@gmail.com>
 *  Duane Nykamp <nykamp@umn.edu>
 *
 * Derived from release 2.0.0-alpha26 of the math-expressions library
 * (https://github.com/kisonecat/math-expressions), which is licensed under GPL-3.0 or Apache-2.0.
 * Used here under the Apache License, Version 2.0 (see NOTICE in this repository), and changed
 * for this package.
 */

// lexer class
//
// Processes input string to return tokens
//
// Token rules:
// array of rules to identify tokens
// Rules will be applied in order until a match is found.
// Each rule is an array of two or three elements
//   First element: a string to be converted into a regular expression
//   Second element: the token type

//   Third element (optional): replacement for actual string matched

import { logger } from "../log";

const log = logger("mv:lexer");
export type TokenRule = [RegExp, string, string?];

export type Token = {
  token_type: string;
  token_text: string;
  original_text: string;
};

class lexer {
  private input: string;
  public location: number;
  // private initial_whitespace: RegExp;

  private rules: TokenRule[];
  private whitespace: RegExp;

  constructor(rawRules: string[][], ws: string = "\\s") {
    this.input = "";
    this.location = 0;

    // regular expression to identify whitespace at beginning
    // this.initial_whitespace = new RegExp("^(" + whitespace + ")+");

    this.whitespace = new RegExp(`^(${ws})+`);
    this.rules = rawRules.map((r) => {
      const [m, char, extra] = r;
      /**
       *   convert first element of each rule to a regular expression that
       * starts at the beginning of the string
       */
      const matcher = new RegExp(`^${m}`);
      const out: TokenRule = [matcher, char];
      if (extra) {
        out.push(extra);
      }
      return out;
    });
  }

  set_input(input) {
    if (typeof input !== "string") throw new Error("Input must be a string");

    this.input = input;
    this.location = 0;
  }

  return_state() {
    return { input: this.input, location: this.location };
  }

  set_state({ input = null, location = 0 } = {}) {
    if (input !== null) {
      this.input = input;
      this.location = location;
    }
  }

  advance({ remove_initial_space = true } = {}): Token {
    log("[advance] input: ", this.input);
    // Find next token at beginning of input and delete from input.
    // Update location to be the position in original input corresponding
    // to end of match.
    // Return token, which is an array of token type and matched string

    // if(this.input.(",")){}
    let result = this.whitespace.exec(this.input);
    const m = this.input.match(this.whitespace);
    log("input:", this.input, "result:", result, m);

    log("ws result:", result);
    if (result) {
      //first find any initial whitespace and adjust location
      let n_whitespace = result[0].length;
      this.input = this.input.slice(n_whitespace);
      this.location += n_whitespace;
      log("location:", this.location, "input now:", this.input);
      // don't remove initial space, return it as next token
      if (!remove_initial_space) {
        return {
          token_type: "SPACE",
          token_text: result[0],
          original_text: result[0],
        };
      }

      // otherwise ignore initial space and continue
    }

    // check for EOF
    if (this.input.length === 0) {
      return {
        token_type: "EOF",
        token_text: "",
        original_text: "",
      };
    }

    // search through each token rule in order, finding first match
    result = null;

    for (var rule of this.rules) {
      result = rule[0].exec(this.input);

      if (result) {
        let n_characters = result[0].length;
        this.input = this.input.slice(n_characters);
        this.location += n_characters;
        break;
      }
    }

    // case that didn't find any matches
    if (result === null) {
      return {
        token_type: "INVALID",
        token_text: this.input[0],
        original_text: this.input[0],
      };
    }

    // log("rule:", rule);
    // found a match, set token
    if (rule.length > 2) {
      // overwrite text by third element of rule
      const out = {
        token_type: rule[1],
        token_text: rule[2],
        original_text: result[0],
      };
      return out;
    } else {
      // log("result: 0:", result[0]);
      return {
        token_type: rule[1],
        token_text: result[0],
        original_text: result[0],
      };
    }
  }

  unput(string) {
    // add string to beginning of input and adjust location

    if (typeof string !== "string") throw new Error("Input must be a string");

    this.location -= string.length;
    this.input = string + this.input;
  }
}

export default lexer;
