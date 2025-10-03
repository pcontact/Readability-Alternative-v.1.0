/**
 * Readability-Alternative 1.0 (Unified Wrapper)
 * 
 * Automatically selects the appropriate implementation depending on the environment:
 * - Node.js (requires HTML string) → uses jsdom internally
 * - Browser (requires Document or HTMLElement)
 * 
 * API is identical for both environments.
 */

import JsdomReadability from './ReadabilityNode.js'; 
import BrowserReadability from './ReadabilityBrowser.js';

class Readability {
  /**
   * Unified constructor for Node.js and browser environments.
   * 
   * @param {string|Document|HTMLElement} input - HTML string (Node.js) or Document/HTMLElement (Browser)
   * @param {Object} [options] - Configuration options (ignoreClasses, thresholds, tagBoosts, excerptLength)
   */
  constructor(input, options = {}) {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      // Node.js environment
      if (typeof input !== 'string') {
        throw new Error("Readability: In Node.js, input must be an HTML string.");
      }
      this._impl = new JsdomReadability(input, options);
    } else {
      // Browser environment
      if (!input || typeof input.querySelectorAll !== 'function') {
        throw new Error("Readability: In the browser, input must be a Document or HTMLElement.");
      }
      this._impl = new BrowserReadability(input, options);
    }
  }

  /**
   * Parses the input and extracts the main content.
   * 
   * @returns {Object|null} - An object with {title, textContent, content, length, excerpt} or null
   */
  parse() {
    return this._impl.parse();
  }
}

export default Readability;
