import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Modal } from '@/components/ui/Modal'

const loginSchema = z.object({
  email: z.string().email('Correo inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
})

type LoginFormData = z.infer<typeof loginSchema>

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
}

export function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = async (data: LoginFormData) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/auth/sign-in/email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      })

      if (!response.ok) {
        const json = await response.json()
        throw new Error(json.message || 'Error al iniciar sesión')
      }

      // Reload para actualizar estado
      window.location.reload()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Acceso de administración" closeLabel="Cerrar" size="sm">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-bold mb-1 uppercase">
            Correo
          </label>
          <input
            {...register('email')}
            type="email"
            id="email"
            autoComplete="email"
            spellCheck={false}
            autoCapitalize="none"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="w-full bg-transparent border border-(--border-color) p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)"
          />
          {errors.email && (
            <p id="email-error" role="alert" className="text-red-700 dark:text-red-400 text-sm mt-1">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="password" className="block text-sm font-bold mb-1 uppercase">
            Contraseña
          </label>
          <input
            {...register('password')}
            type="password"
            id="password"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? 'password-error' : undefined}
            className="w-full bg-transparent border border-(--border-color) p-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-(--accent)"
          />
          {errors.password && (
            <p id="password-error" role="alert" className="text-red-700 dark:text-red-400 text-sm mt-1">{errors.password.message}</p>
          )}
        </div>

        {error && (
          <div role="alert" className="border border-red-600 text-red-700 dark:text-red-400 p-3 text-sm">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 border border-(--border-color) py-2 px-4 font-bold hover:bg-(--bg-secondary) focus-visible:ring-2 focus-visible:ring-(--accent) focus-visible:ring-offset-2"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isLoading}
            className="flex-1 bg-(--text-primary) text-(--bg-primary) font-bold py-2 px-4 disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-(--accent) focus-visible:ring-offset-2"
          >
            {isLoading ? 'Entrando…' : 'Entrar'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
