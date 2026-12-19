/*
 * x-spreadsheet
 * Copyright (c) 2017 myliang
 * https://github.com/myliang/x-spreadsheet
 *
 * Licensed under the MIT License.
 * Portions of this file were adapted for @ocean-office-viewer/core.
 */
import ToggleItem from './toggle_item';

export default class Italic extends ToggleItem {
  constructor() {
    super('font-italic', 'Ctrl+I');
  }
}
