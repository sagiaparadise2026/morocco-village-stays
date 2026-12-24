import type { ErrorComponentProps } from "@tanstack/react-router";

export function RouteError({ error }: ErrorComponentProps) {
  const message = error instanceof Error ? error.message : "Une erreur est survenue.";
  return <p className="container-page py-20 text-center text-muted-foreground">{message}</p>;
}
