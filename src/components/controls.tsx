import { ArrowUpDown, ClipboardList, Plus, Search, X } from "lucide-react";
import { getFieldCaseActionCopy } from "../app/helpers";
import type { FieldCase } from "../types";

export function FieldCaseActionButton({
  className = "small-action",
  existingCase,
  iconSize,
  onClick,
  subjectName,
}: {
  className?: string;
  existingCase?: FieldCase;
  iconSize?: number;
  onClick: () => void;
  subjectName: string;
}) {
  const ActionIcon = existingCase ? ClipboardList : Plus;
  const actionLabel = existingCase ? "Open existing field case" : "Create field case";
  const buttonClassName = className.includes("case-action") ? className : `${className} case-action`;

  return (
    <button
      className={buttonClassName}
      type="button"
      aria-label={`${actionLabel} for ${subjectName}`}
      onClick={onClick}
    >
      <ActionIcon size={iconSize ?? (className.includes("row-action") ? 15 : 14)} />
      {getFieldCaseActionCopy(existingCase)}
    </button>
  );
}

export function TableSearchControl({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="table-search-control">
      <Search size={16} />
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        aria-label={label}
        autoComplete="off"
        spellCheck={false}
        onChange={(event) => onChange(event.target.value)}
      />
      {value ? (
        <button className="search-clear" type="button" aria-label={`Clear ${label.toLowerCase()}`} onClick={() => onChange("")}>
          <X size={14} />
        </button>
      ) : null}
    </label>
  );
}

export function SortControl({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="table-sort-control">
      <ArrowUpDown size={15} />
      <span>{label}</span>
      <select value={value} aria-label={label} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}
