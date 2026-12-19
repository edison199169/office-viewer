/*
 * x-spreadsheet
 * Copyright (c) 2017 myliang
 * https://github.com/myliang/x-spreadsheet
 *
 * Licensed under the MIT License.
 * Portions of this file were adapted for @ocean-office-viewer/core.
 */
import Item from './item';
import Icon from '../icon';

export default class IconItem extends Item {
  element() {
    return super.element()
      .child(new Icon(this.tag))
      .on('click', () => {
        this.trackTelemetry();
        this.change(this.tag);
      });
  }

  setState(disabled) {
    this.el.disabled(disabled);
  }
}
