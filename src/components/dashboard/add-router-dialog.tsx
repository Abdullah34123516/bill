"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Checkbox } from "@/components/ui/checkbox"
import { Loader2, AlertTriangle } from "lucide-react"

interface AddRouterDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddRouterDialog({ open, onOpenChange, onSuccess }: AddRouterDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    host: "",
    port: "8728",
    username: "",
    password: "",
    skipConnectionTest: false,
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [canSkip, setCanSkip] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/routers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          host: formData.host,
          port: parseInt(formData.port),
          username: formData.username,
          password: formData.password,
          skipConnectionTest: formData.skipConnectionTest,
        }),
      })

      if (response.ok) {
        const data = await response.json()
        setFormData({
          name: "",
          host: "",
          port: "8728",
          username: "",
          password: "",
          skipConnectionTest: false,
        })
        onOpenChange(false)
        onSuccess()
        
        // Show success message if connection was skipped
        if (data.connectionSkipped) {
          alert(data.message)
        }
      } else {
        const data = await response.json()
        setError(data.error || "Failed to add router")
        setCanSkip(data.canSkip || false)
      }
    } catch (error) {
      setError("Error adding router")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add MikroTik Router</DialogTitle>
          <DialogDescription>
            Add a new MikroTik router to your ISP management system
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {error && (
              <Alert variant="destructive">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="name" className="text-right">
                Name
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="host" className="text-right">
                Host/IP
              </Label>
              <Input
                id="host"
                value={formData.host}
                onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                className="col-span-3"
                placeholder="192.168.1.1"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="port" className="text-right">
                Port
              </Label>
              <Input
                id="port"
                type="number"
                value={formData.port}
                onChange={(e) => setFormData({ ...formData, port: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="username" className="text-right">
                Username
              </Label>
              <Input
                id="username"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="password" className="text-right">
                Password
              </Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="col-span-3"
                required
              />
            </div>

            {canSkip && (
              <div className="grid grid-cols-4 items-center gap-4">
                <div className="col-span-4 flex items-center space-x-2">
                  <Checkbox
                    id="skipConnectionTest"
                    checked={formData.skipConnectionTest}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, skipConnectionTest: !!checked })
                    }
                  />
                  <Label htmlFor="skipConnectionTest" className="text-sm">
                    Skip connection test (add router without testing connection)
                  </Label>
                </div>
              </div>
            )}
          </div>
          
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Add Router
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}