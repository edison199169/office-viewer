/*
 * x-spreadsheet
 * Copyright (c) 2017 myliang
 * https://github.com/myliang/x-spreadsheet
 *
 * Licensed under the MIT License.
 * Portions of this file were adapted for @ocean-office-viewer/core.
 */
import DropdownItem from './dropdown_item';
import DropdownFontsize from '../dropdown_fontsize';

export default class Format extends DropdownItem {
  constructor() {
    super('font-size');
  }

  getValue(it) {
    return it.pt;
  }

  dropdown() {
    return new DropdownFontsize();
  }
}
