import { FC, ChangeEvent } from 'react';

type CheckboxProps = {
  checked: boolean;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  label?: string;
};

const Checkbox: FC<CheckboxProps> = ({ checked, onChange, label }) => (
  <label className="flex cursor-pointer items-center gap-15">
    <input
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="cursor-pointer accent-brand"
      style={{ width: '20px', height: '20px' }}
    />
    {label && <span className="text-sm text-text">{label}</span>}
  </label>
);

export { Checkbox };
