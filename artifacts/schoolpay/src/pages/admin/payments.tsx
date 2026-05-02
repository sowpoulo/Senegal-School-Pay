import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useListPayments, useUpdatePayment, getListPaymentsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { formatCFA, formatDate } from "@/lib/format";
import { CreditCard, CheckCircle2, XCircle, Search, Calendar as CalendarIcon } from "lucide-react";
import { format } from "date-fns";

export default function AdminPayments() {
  const { schoolId } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [status, setStatus] = useState<string>("all");
  const [month, setMonth] = useState<string>("all");

  const queryParams = {
    ...(status !== "all" ? { status: status as any } : {}),
    ...(month !== "all" ? { month } : {})
  };

  const { data: payments, isLoading } = useListPayments(schoolId!, queryParams, {
    query: {
      enabled: !!schoolId,
      queryKey: getListPaymentsQueryKey(schoolId!, queryParams)
    }
  });

  const updatePaymentMutation = useUpdatePayment();

  const handleMarkAsPaid = async (paymentId: number) => {
    try {
      await updatePaymentMutation.mutateAsync({
        schoolId: schoolId!,
        paymentId,
        data: {
          status: "paid",
          method: "cash",
          paidAt: new Date().toISOString()
        }
      });

      queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey(schoolId!) });
      toast({
        title: "Payment marked as paid",
        description: "The payment status has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error?.data?.message || "Failed to update payment status",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid": return <Badge variant="default" className="bg-primary"><CheckCircle2 className="mr-1 h-3 w-3" /> Paid</Badge>;
      case "pending": return <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">Pending</Badge>;
      case "failed": return <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3" /> Failed</Badge>;
      case "cancelled": return <Badge variant="outline">Cancelled</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  // Generate an array of recent months for the filter
  const recentMonths = Array.from({ length: 6 }).map((_, i) => {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    return format(d, "MMM").toLowerCase();
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground">Payments</h2>
          <p className="text-muted-foreground mt-1">Track all payment transactions and statuses.</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Filter by Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                </SelectContent>
              </Select>

              <Select value={month} onValueChange={setMonth}>
                <SelectTrigger className="w-[160px]">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  <SelectValue placeholder="Filter by Month" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Months</SelectItem>
                  {recentMonths.map(m => (
                    <SelectItem key={m} value={m}>{m.toUpperCase()}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div className="text-sm text-muted-foreground">
              Showing {payments?.length || 0} transactions
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex justify-between items-center">
                  <div className="space-y-2">
                    <Skeleton className="h-5 w-48" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-8 w-24" />
                </div>
              ))}
            </div>
          ) : payments && payments.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Fee Details</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="w-[100px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment: any) => (
                  <TableRow key={payment.id}>
                    <TableCell className="font-medium">
                      {payment.studentName}
                      <div className="text-xs text-muted-foreground font-normal">Class: {payment.classLevel}</div>
                    </TableCell>
                    <TableCell>
                      <div>{payment.feeName}</div>
                      {payment.month && (
                        <div className="text-xs text-muted-foreground uppercase">{payment.month}</div>
                      )}
                    </TableCell>
                    <TableCell className="text-sm">
                      {formatDate(payment.paidAt || payment.createdAt)}
                    </TableCell>
                    <TableCell>
                      {payment.method ? (
                        <span className="capitalize text-sm">{payment.method.replace('_', ' ')}</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                      {payment.referenceNumber && (
                        <div className="text-[10px] text-muted-foreground truncate max-w-[100px]" title={payment.referenceNumber}>
                          Ref: {payment.referenceNumber}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCFA(payment.amount)}
                    </TableCell>
                    <TableCell className="text-center">
                      {getStatusBadge(payment.status)}
                    </TableCell>
                    <TableCell>
                      {payment.status === "pending" && (
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => handleMarkAsPaid(payment.id)}
                          disabled={updatePaymentMutation.isPending}
                        >
                          Mark Paid
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-12">
              <CreditCard className="h-12 w-12 mx-auto text-muted-foreground opacity-50 mb-3" />
              <h3 className="text-lg font-medium">No payments found</h3>
              <p className="text-muted-foreground text-sm mt-1">
                Try adjusting your filters to see more results.
              </p>
              {(status !== "all" || month !== "all") && (
                <Button 
                  variant="outline" 
                  className="mt-4"
                  onClick={() => {
                    setStatus("all");
                    setMonth("all");
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
