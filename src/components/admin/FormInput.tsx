import { useFormContext } from 'react-hook-form'
import { cn } from '@/lib/utils'

interface FormInputProps {
  name: string
  label?: string
  type?: 'text' | 'email' | 'password' | 'number' | 'url' | 'date'
  placeholder?: string
  required?: boolean
  className?: string
}

export function FormInput({
  name,
  label,
  type = 'text',
  placeholder,
  required = false,
  className
}: FormInputProps) {
  const {
    register,
    formState: { errors }
  } = useFormContext()

  const error = errors[name]

  return (
    <div className={cn('space-y-1', className)}>
      {label && (
        <label htmlFor={name} className="block text-sm font-bold uppercase">
          {label}
          {required && <span className="text-red-700 ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <input
        {...register(name)}
        type={type}
        id={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        aria-required={required || undefined}
        placeholder={placeholder}
        className={cn(
          'w-full border border-black p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-black',
          error && 'border-red-600 focus-visible:ring-red-600'
        )}
      />
      {error && (
        <p id={`${name}-error`} role="alert" className="text-red-700 text-sm">
          {error.message as string}
        </p>
      )}
    </div>
  )
}

interface FormSelectProps {
  name: string
  label?: string
  options: { value: string; label: string }[]
  required?: boolean
  className?: string
  placeholder?: string
}

export function FormSelect({
  name,
  label,
  options,
  required = false,
  className,
  placeholder
}: FormSelectProps) {
  const {
    register,
    formState: { errors }
  } = useFormContext()

  const error = errors[name]

  return (
    <div className={cn('space-y-1', className)}>
      {label && (
        <label htmlFor={name} className="block text-sm font-bold uppercase">
          {label}
          {required && <span className="text-red-700 ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <select
        {...register(name)}
        id={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        aria-required={required || undefined}
        className={cn(
          'w-full border border-black p-2 bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-black',
          error && 'border-red-600 focus-visible:ring-red-600'
        )}
      >
        {placeholder && (
          <option value="">{placeholder}</option>
        )}
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${name}-error`} role="alert" className="text-red-700 text-sm">
          {error.message as string}
        </p>
      )}
    </div>
  )
}

interface FormTextareaProps {
  name: string
  label?: string
  placeholder?: string
  rows?: number
  required?: boolean
  className?: string
}

export function FormTextarea({
  name,
  label,
  placeholder,
  rows = 4,
  required = false,
  className
}: FormTextareaProps) {
  const {
    register,
    formState: { errors }
  } = useFormContext()

  const error = errors[name]

  return (
    <div className={cn('space-y-1', className)}>
      {label && (
        <label htmlFor={name} className="block text-sm font-bold uppercase">
          {label}
          {required && <span className="text-red-700 ml-1" aria-hidden="true">*</span>}
        </label>
      )}
      <textarea
        {...register(name)}
        id={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        aria-required={required || undefined}
        placeholder={placeholder}
        rows={rows}
        className={cn(
          'w-full border border-black p-2 resize-y focus:outline-none focus-visible:ring-2 focus-visible:ring-black',
          error && 'border-red-600 focus-visible:ring-red-600'
        )}
      />
      {error && (
        <p id={`${name}-error`} role="alert" className="text-red-700 text-sm">
          {error.message as string}
        </p>
      )}
    </div>
  )
}
