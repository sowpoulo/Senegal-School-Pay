import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useListFees, useCreateFee, useDeleteFee, getListFeesQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { formatCFA } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Receipt, Plus, Trash2, Edit } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const feeSchema = z.object({
  name: z.string().min(2, "Name is required"),
  type: z.enum(["registration", "monthly", "annual", "other"]),
  amount: z.coerce.number().min(1, "Amount must be greater than 0"),
  classLevel: z.string().optional().or(z.literal('')),
  description: z.string().optional(),
});

type FeeFormValues = z.infer<typeof feeSchema>;

export default function AdminFees() {
  const { schoolId } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const { data: fees, isLoading } = useListFees(schoolId!, {
    query: {
      enabled: !!schoolId,
      queryKey: getListFeesQueryKey(schoolId!)
    }
  });

  const createFeeMutation = useCreateFee();
  const deleteFeeMutation = useDeleteFee();

  const form = useForm<FeeFormValues>({
    resolver: zodResolver(feeSchema),
    defaultValues: {
      name: "",
      type: "monthly",
      amount: 0,
      classLevel: "",
      description: "",
    },
  });

  const onSubmit = async (data: FeeFormValues) => {
    try {
      await createFeeMutation.mutateAsync({
        schoolId: schoolId!,
        data: {
          ...data,
          classLevel: data.classLevel === "all" || data.classLevel === "" ? undefined : data.classLevel,
        }
      });

      queryClient.invalidateQueries({ queryKey: getListFeesQueryKey(schoolId!) });
      setIsAddOpen(false);
      form.reset();
      
      toast({
        title: "Fee created",
        description: "The fee structure has been successfully added.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.data?.message || "Failed to create fee",
      });
    }
  };

  const handleDelete = async (feeId: number) => {
    try {
      await deleteFeeMutation.mutateAsync({
        schoolId: schoolId!,
        feeId
      });
      queryClient.invalidateQueries({ queryKey: getListFeesQueryKey(schoolId!) });
      toast({
        title: "Fee deleted",
        description: "The fee has been successfully removed.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.data?.message || "Failed to delete fee. It may be in use.",
      });
    }
  };

  const getFeeTypeBadge = (type: string) => {
    switch (type) {
      case "monthly": return <Badge variant="secondary">Monthly</Badge>;
      case "registration": return <Badge variant="default" className="bg-blue-600 hover:bg-blue-700">Registration</Badge>;
      case "annual": return <Badge variant="default" className="bg-purple-600 hover:bg-purple-700">Annual</Badge>;
      default: return <Badge variant="outline">Other</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Fee Structures</h2>
          <p className="text-muted-foreground mt-1">Manage school fees, tuition, and other charges.</p>
        </div>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add Fee
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New Fee</DialogTitle>
              <DialogDescription>
                Define a new fee structure to be assigned to students.
              </DialogDescription>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fee Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. October Tuition" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="registration">Registration</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                            <SelectItem value="annual">Annual</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="amount"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Amount (FCFA)</FormLabel>
                        <FormControl>
                          <Input type="number" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="classLevel"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Target Class (Optional)</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="All Classes" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="all">All Classes</SelectItem>
                          <SelectItem value="6eme">6ème</SelectItem>
                          <SelectItem value="5eme">5ème</SelectItem>
                          <SelectItem value="4eme">4ème</SelectItem>
                          <SelectItem value="3eme">3ème</SelectItem>
                          <SelectItem value="2nde">2nde</SelectItem>
                          <SelectItem value="1ere">1ère</SelectItem>
                          <SelectItem value="Terminale">Terminale</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description (Optional)</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsAddOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createFeeMutation.isPending}>
                    {createFeeMutation.isPending ? "Saving..." : "Save Fee"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : fees && fees.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fee Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Target Class</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fees.map((fee) => (
                  <TableRow key={fee.id}>
                    <TableCell className="font-medium">
                      <div>{fee.name}</div>
                      {fee.description && (
                        <div className="text-xs text-muted-foreground mt-1">{fee.description}</div>
                      )}
                    </TableCell>
                    <TableCell>{getFeeTypeBadge(fee.type)}</TableCell>
                    <TableCell>
                      {fee.classLevel ? (
                        <Badge variant="outline">{fee.classLevel}</Badge>
                      ) : (
                        <span className="text-sm text-muted-foreground">All Classes</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCFA(fee.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Fee Structure</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete '{fee.name}'? 
                                This will not affect existing payments, but will prevent this fee from being assigned to new students.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction 
                                onClick={() => handleDelete(fee.id)}
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <Receipt className="h-12 w-12 mx-auto text-muted-foreground opacity-50 mb-3" />
              <h3 className="text-lg font-medium">No fees defined</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Create your first fee structure to start tracking payments.
              </p>
              <Button className="mt-4" onClick={() => setIsAddOpen(true)}>
                Add Fee
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
