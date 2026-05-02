import { useLocation } from "wouter";
import { useGetParentPayments, getGetParentPaymentsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCFA, formatDate } from "@/lib/format";
import { ReceiptText, CheckCircle2, XCircle } from "lucide-react";

export default function ParentPayments() {
  const { data: payments, isLoading } = useGetParentPayments({
    query: {
      queryKey: getGetParentPaymentsQueryKey()
    }
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "paid": return <Badge variant="default" className="bg-primary"><CheckCircle2 className="mr-1 h-3 w-3" /> Paid</Badge>;
      case "pending": return <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400">Pending</Badge>;
      case "failed": return <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3" /> Failed</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-foreground">Payment History</h2>
        <p className="text-muted-foreground mt-1">View all past transactions and receipts.</p>
      </div>

      <Card>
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
                  <TableHead>Date</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Fee Description</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {payments.map((payment: any) => (
                  <TableRow key={payment.id}>
                    <TableCell className="text-sm whitespace-nowrap">
                      {formatDate(payment.paidAt || payment.createdAt)}
                    </TableCell>
                    <TableCell className="font-medium text-sm">
                      {payment.studentName}
                    </TableCell>
                    <TableCell className="text-sm">
                      {payment.feeName}
                      {payment.month && (
                        <span className="ml-2 text-xs text-muted-foreground uppercase">({payment.month})</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {payment.method ? (
                        <span className="capitalize text-sm">{payment.method.replace('_', ' ')}</span>
                      ) : (
                        <span className="text-muted-foreground text-xs">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCFA(payment.amount)}
                    </TableCell>
                    <TableCell className="text-center">
                      {getStatusBadge(payment.status)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-16 px-4">
              <ReceiptText className="h-16 w-16 mx-auto text-muted-foreground opacity-30 mb-4" />
              <h3 className="text-lg font-medium">No payment history</h3>
              <p className="text-muted-foreground text-sm mt-1 max-w-md mx-auto">
                When you make payments for school fees, they will appear here with downloadable receipts.
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
