"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Loader2 } from "lucide-react"

interface AddPlanDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function AddPlanDialog({ open, onOpenChange, onSuccess }: AddPlanDialogProps) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    billingCycle: "MONTHLY",
    downloadSpeed: "",
    uploadSpeed: "",
    dataLimit: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch("/api/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          price: parseFloat(formData.price),
          downloadSpeed: parseInt(formData.downloadSpeed),
          uploadSpeed: parseInt(formData.uploadSpeed),
          dataLimit: formData.dataLimit ? parseInt(formData.dataLimit) : null,
        }),
      })

      if (response.ok) {
        setFormData({
          name: "",
          description: "",
          price: "",
          billingCycle: "MONTHLY",
          downloadSpeed: "",
          uploadSpeed: "",
          dataLimit: "",
        })
        onOpenChange(false)
        onSuccess()
      } else {
        const data = await response.json()
        setError(data.error || "Failed to add plan")
      }
    } catch (error) {
      setError("Error adding plan")
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Service Plan</DialogTitle>
          <DialogDescription>
            Create a new service plan with pricing and speed limits
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {error && (
              <Alert variant="destructive">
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
              <Label htmlFor="description" className="text-right">
                Description
              </Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="col-span-3"
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="price" className="text-right">
                Price ($)
              </Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="col-span-3"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="billingCycle" className="text-right">
                Billing Cycle
              </Label>
              <Select value={formData.billingCycle} onValueChange={(value) => setFormData({ ...formData, billingCycle: value })}>
                <SelectTrigger className="col-span-3">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DAILY">Daily</SelectItem>
                  <SelectItem value="WEEKLY">Weekly</SelectItem>
                  <SelectItem value="MONTHLY">Monthly</SelectItem>
                  <SelectItem value="YEARLY">Yearly</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="downloadSpeed" className="text-right">
                Download (Kbps)
              </Label>
              <Input
                id="downloadSpeed"
                type="number"
                value={formData.downloadSpeed}
                onChange={(e) => setFormData({ ...formData, downloadSpeed: e.target.value })}
                className="col-span-3"
                placeholder="1024"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="uploadSpeed" className="text-right">
                Upload (Kbps)
              </Label>
              <Input
                id="uploadSpeed"
                type="number"
                value={formData.uploadSpeed}
                onChange={(e) => setFormData({ ...formData, uploadSpeed: e.target.value })}
                className="col-span-3"
                placeholder="512"
                required
              />
            </div>
            
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="dataLimit" className="text-right">
                Data Limit (MB)
              </Label>
              <Input
                id="dataLimit"
                type="number"
                value={formData.dataLimit}
                onChange={(e) => setFormData({ ...formData, dataLimit: e.target.value })}
                className="col-span-3"
                placeholder="Leave empty for unlimited"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Add Plan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}