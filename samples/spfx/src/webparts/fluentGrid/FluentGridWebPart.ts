import * as React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { IReadonlyTheme } from '@microsoft/sp-component-base';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';

import { Orders } from './components/Orders';

export default class FluentGridWebPart extends BaseClientSideWebPart<object> {
  private _isDarkTheme: boolean = false;
  private _root: Root | undefined;

  public render(): void {
    if (!this._root) {
      // a page can hold several web parts, and each needs its own element ids
      this._root = createRoot(this.domElement, { identifierPrefix: this.instanceId });
    }
    this._root.render(React.createElement(Orders, { isDarkTheme: this._isDarkTheme }));
  }

  protected onThemeChanged(currentTheme: IReadonlyTheme | undefined): void {
    this._isDarkTheme = !!currentTheme?.isInverted;
  }

  protected onDispose(): void {
    this._root?.unmount();
    this._root = undefined;
  }
}
