`src/styles.css`

```css
@import "@4mritgiri/npdatetime/picker.css";
```

`date-field.ts`

```typescript
import { Component, ElementRef, OnDestroy, afterNextRender, forwardRef, input, viewChild } from "@angular/core";
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from "@angular/forms";
import NepaliDatePicker, { NepaliDatePickerOptions } from "@4mritgiri/npdatetime";

const options: NepaliDatePickerOptions = {
  mode: "BS",
  disableFutureDates: true,
};

@Component({
  selector: "app-date-field",
  // The picker wraps the input, so the input needs a parent of its own.
  template: `<div (focusout)="touched()"><input #field [attr.name]="name()" aria-label="Date"></div>`,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => DateField), multi: true }],
})
export class DateField implements ControlValueAccessor, OnDestroy {
  readonly name = input<string>();
  private readonly field = viewChild.required<ElementRef<HTMLInputElement>>("field");
  private picker?: NepaliDatePicker;
  private value = "";
  private disabled = false;
  private changed = (_value: string) => {};
  protected touched = () => {};

  constructor() {
    // only in the browser, so that it also works with server-side rendering
    afterNextRender(() => {
      const element = this.field().nativeElement;
      element.value = this.value;
      element.disabled = this.disabled;
      this.picker = new NepaliDatePicker(element, {
        ...options,
        onChange: () => this.changed((this.value = element.value)),
      });
    });
  }

  writeValue(value: string | null) {
    this.value = value ?? "";
    this.picker?.setValue(this.value);
  }
  registerOnChange(changed: (value: string) => void) {
    this.changed = changed;
  }
  registerOnTouched(touched: () => void) {
    this.touched = touched;
  }
  setDisabledState(disabled: boolean) {
    this.disabled = disabled;
    if (this.picker) this.picker.input.disabled = disabled;
  }
  ngOnDestroy() {
    this.picker?.destroy();
  }
}
```

`form.ts`

```typescript
import { Component } from "@angular/core";
import { FormControl, ReactiveFormsModule } from "@angular/forms";
import { DateField } from "./date-field";

@Component({
  selector: "app-form",
  imports: [DateField, ReactiveFormsModule],
  template: `<app-date-field name="date" [formControl]="date" />`,
})
export class Form {
  // works in a FormGroup and with [(ngModel)] too
  readonly date = new FormControl("", { nonNullable: true });
}
```
