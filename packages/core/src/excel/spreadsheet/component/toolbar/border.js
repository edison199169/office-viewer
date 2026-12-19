/*
 * x-spreadsheet
 * Copyright (c) 2017 myliang
 * https://github.com/myliang/x-spreadsheet
 *
 * Licensed under the MIT License.
 * Portions of this file were adapted for @ocean-office-viewer/core.
 */
import DropdownItem from './dropdown_item';
import DropdownBorder from '../dropdown_border';

export default class Border extends DropdownItem {
  constructor() {
    super('border');
  }

  dropdown() {
    return new DropdownBorder();
  }
}
