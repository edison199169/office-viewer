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

export default class Find extends Item {
  constructor() {
    super('find');
  }

  element() {
    return super.element()
      .child(new Icon('find'))
      .on('click', () => {
        this.trackTelemetry();
        this.change('find', true);
      });
  }
}
