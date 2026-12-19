/*
 * x-spreadsheet
 * Copyright (c) 2017 myliang
 * https://github.com/myliang/x-spreadsheet
 *
 * Licensed under the MIT License.
 * Portions of this file were adapted for @ocean-office-viewer/core.
 */
import Dropdown from './dropdown';
import { h } from './element';
import { fontSizes } from '../core/font';
import { cssPrefix } from '../config';

export default class DropdownFontSize extends Dropdown {
  constructor() {
    const entries = fontSizes.map((it) => ({
      el: h('div', `${cssPrefix}-item`).child(`${it.pt}`),
      size: it,
    }));
    super(
      '11',
      'auto',
      true,
      'bottom-left',
      ...entries.map((entry) => entry.el),
    );
    for (let i = 0; i < entries.length; i += 1) {
      const { el, size } = entries[i];
      el.on('click', () => {
        this.setTitle(`${size.pt}`);
        this.change(size);
      });
    }
  }
}
