import { useState } from 'react'
import { useToast } from '../ui'
import { ApiError } from './api'

/** Acción de un solo clic: muestra el giro y avisa de cómo terminó. */
export function useAction() {
  const toast = useToast()
  const [running, setRunning] = useState<string>()
  const run = async (name: string, task: () => Promise<unknown>, done?: string) => {
    setRunning(name)
    try {
      await task()
      if (done) toast({ title: done })
      return true
    } catch (problem) {
      if (!(problem instanceof ApiError)) throw problem
      toast({ tone: 'danger', title: problem.message })
      return false
    } finally {
      setRunning(undefined)
    }
  }
  return { running, run }
}
