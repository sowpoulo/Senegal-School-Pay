import { useState } from "react";
import { useListSchools, useCreateSchool, useUpdateSchool, getListSchoolsQueryKey } from "@workspace/api-client-react";
import type { School } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Plus, Building2, Users, Pencil, MapPin, Phone, Mail } from "lucide-react";

const schoolSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  address: z.string().optional(),
  city: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
});

type SchoolFormValues = z.infer<typeof schoolSchema>;

function SchoolForm({
  defaultValues,
  onSuccess,
  schoolId,
}: {
  defaultValues?: SchoolFormValues;
  onSuccess: () => void;
  schoolId?: number;
}) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const createMutation = useCreateSchool();
  const updateMutation = useUpdateSchool();

  const form = useForm<SchoolFormValues>({
    resolver: zodResolver(schoolSchema),
    defaultValues: defaultValues ?? { name: "", address: "", city: "", phone: "", email: "" },
  });

  const onSubmit = async (values: SchoolFormValues) => {
    try {
      const body = {
        name: values.name,
        address: values.address || undefined,
        city: values.city || undefined,
        phone: values.phone || undefined,
        email: values.email || undefined,
      };

      if (schoolId) {
        await updateMutation.mutateAsync({ schoolId, data: body });
        toast({ title: "School updated successfully" });
      } else {
        await createMutation.mutateAsync({ data: body });
        toast({ title: "School created successfully" });
      }

      queryClient.invalidateQueries({ queryKey: getListSchoolsQueryKey() });
      onSuccess();
    } catch {
      toast({ title: "Error", description: "Failed to save school", variant: "destructive" });
    }
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>School Name *</FormLabel>
              <FormControl>
                <Input placeholder="École Al-Azhar Dakar" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>City</FormLabel>
                <FormControl>
                  <Input placeholder="Dakar" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="phone"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Phone</FormLabel>
                <FormControl>
                  <Input placeholder="+221 77 000 0000" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <FormField
          control={form.control}
          name="address"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Address</FormLabel>
              <FormControl>
                <Input placeholder="123 Rue Félix Faure" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="contact@school.sn" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex gap-2 justify-end pt-2">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Saving…" : schoolId ? "Update School" : "Create School"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function SchoolCard({ school }: { school: School }) {
  const [editOpen, setEditOpen] = useState(false);

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Building2 className="h-5 w-5 text-primary" />
            </div>
            <div>
              <CardTitle className="text-base leading-tight">{school.name}</CardTitle>
              {school.city && (
                <CardDescription className="flex items-center gap-1 mt-0.5">
                  <MapPin className="h-3 w-3" /> {school.city}
                </CardDescription>
              )}
            </div>
          </div>
          <Dialog open={editOpen} onOpenChange={setEditOpen}>
            <DialogTrigger asChild>
              <Button variant="ghost" size="icon" className="h-7 w-7 flex-shrink-0">
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Edit School</DialogTitle>
              </DialogHeader>
              <SchoolForm
                schoolId={school.id}
                defaultValues={{
                  name: school.name,
                  city: school.city ?? "",
                  address: school.address ?? "",
                  phone: school.phone ?? "",
                  email: school.email ?? "",
                }}
                onSuccess={() => setEditOpen(false)}
              />
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-2">
        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1 text-xs">
            <Users className="h-3 w-3" />
            {school.studentCount} student{school.studentCount !== 1 ? "s" : ""}
          </Badge>
        </div>
        <div className="space-y-1 text-xs text-muted-foreground">
          {school.phone && (
            <div className="flex items-center gap-1.5">
              <Phone className="h-3 w-3" /> {school.phone}
            </div>
          )}
          {school.email && (
            <div className="flex items-center gap-1.5">
              <Mail className="h-3 w-3" /> {school.email}
            </div>
          )}
          {school.address && (
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3 w-3" /> {school.address}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function SuperAdminSchools() {
  const [createOpen, setCreateOpen] = useState(false);
  const { data: schools, isLoading } = useListSchools();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Schools</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Manage all schools on the platform
          </p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button className="flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add School
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add New School</DialogTitle>
            </DialogHeader>
            <SchoolForm onSuccess={() => setCreateOpen(false)} />
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : schools && schools.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {schools.map((school) => (
            <SchoolCard key={school.id} school={school} />
          ))}
        </div>
      ) : (
        <div className="text-center py-16">
          <Building2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium">No schools yet</h3>
          <p className="text-muted-foreground text-sm mt-1 mb-4">
            Add the first school to get started.
          </p>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add School
          </Button>
        </div>
      )}
    </div>
  );
}
