"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/24/outline";

export type BaseInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label?: string;
  error?: string | null;
  helperText?: string;
  leftIcon?: ReactNode;
  rightSlot?: ReactNode;
};

export default function BaseInput({
  label,
  error,
  helperText,
  leftIcon,
  rightSlot,
  type = "text",
  className = "",
  id,
  ...rest
}: BaseInputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const [mostrarSenha, setMostrarSenha] = useState(false);

  const ehSenha = type === "password";
  const tipoEfetivo = ehSenha && mostrarSenha ? "text" : type;

  return (
    <div className="space-y-1.5">
      {(label || rightSlot) && (
        <div className="flex items-center justify-between gap-2">
          {label && (
            <label htmlFor={inputId} className="block text-xs font-semibold text-marinho">
              {label}
            </label>
          )}
          {rightSlot}
        </div>
      )}

      <div className="relative">
        {leftIcon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-mudo"
          >
            {leftIcon}
          </span>
        )}

        <input
          id={inputId}
          type={tipoEfetivo}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-lg border bg-white py-2.5 text-sm text-marinho placeholder:text-mudo/70 transition-colors focus:outline-none focus:ring-2 ${
            leftIcon ? "pl-10" : "pl-3.5"
          } ${ehSenha ? "pr-10" : "pr-3.5"} ${
            error
              ? "border-red-400 focus:border-red-500 focus:ring-red-200"
              : "border-linha focus:border-rio focus:ring-rio/20"
          } ${className}`}
          {...rest}
        />

        {ehSenha && (
          <button
            type="button"
            tabIndex={-1}
            aria-label={mostrarSenha ? "Ocultar senha" : "Mostrar senha"}
            onClick={() => setMostrarSenha((v) => !v)}
            className="absolute inset-y-0 right-2.5 flex items-center rounded p-1 text-mudo hover:text-marinho"
          >
            {mostrarSenha ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {error}
        </p>
      )}
      {!error && helperText && <p className="text-xs text-mudo">{helperText}</p>}
    </div>
  );
}
