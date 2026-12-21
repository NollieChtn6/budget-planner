"use client";

import { useEffect, useState } from "react";
import { createExpenseAction } from "@/actions/expense";
import { initialExpenseActionState } from "@/actions/expense-state";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFeedbackActionState } from "@/lib/use-feedback-action-state";
import { ProvisionExhaustionPrompt } from "./provision-exhaustion-prompt";

export function AddExpenseForm({
  envelopes,
  provisions,
  categories,
  minDate,
  maxDate,
  defaultDate,
  knownPlaces,
  lastUsedCategoryId,
  defaultTarget: presetTarget,
  onSuccess,
}: {
  envelopes: { id: string; label: string }[];
  provisions: { id: string; label: string }[];
  categories: { id: string; label: string; defaultEnvelopeId?: string }[];
  minDate: string;
  maxDate: string;
  defaultDate: string;
  knownPlaces: string[];
  lastUsedCategoryId: string | null;
  /** Presets "Imputer à", e.g. from a provision card's "Dépenser" action. */
  defaultTarget?: string;
  onSuccess?: () => void;
}) {
  const [state, formAction, pending] = useFeedbackActionState(
    createExpenseAction,
    initialExpenseActionState,
  );
  const [exhaustionResolved, setExhaustionResolved] = useState(false);
  useEffect(() => {
    if (state.provisionExhausted) {
      setExhaustionResolved(false);
    }
  }, [state.provisionExhausted]);
  useEffect(() => {
    if (state.status === "success" && !state.provisionExhausted) {
      onSuccess?.();
    }
  }, [state.status, state.provisionExhausted, onSuccess]);
  // Derived data (docs/domain/model.md): defaults to the last category actually
  // used, falling back to the first one if it's since been archived.
  const initialCategoryId =
    (lastUsedCategoryId && categories.some((c) => c.id === lastUsedCategoryId)
      ? lastUsedCategoryId
      : categories[0]?.id) ?? undefined;
  const envelopeTargetFor = (categoryId: string | undefined) => {
    const defaultEnvelopeId = categories.find((c) => c.id === categoryId)?.defaultEnvelopeId;
    return defaultEnvelopeId && envelopes.some((e) => e.id === defaultEnvelopeId)
      ? `envelope:${defaultEnvelopeId}`
      : undefined;
  };
  const fallbackTarget =
    envelopes.length > 0 ? `envelope:${envelopes[0]?.id}` : `provision:${provisions[0]?.id}`;
  const [categoryId, setCategoryId] = useState(initialCategoryId);
  const [target, setTarget] = useState(
    presetTarget ?? envelopeTargetFor(initialCategoryId) ?? fallbackTarget,
  );

  // Picking a category proposes its default envelope; a category without one leaves
  // the current target untouched.
  const selectCategory = (value: string | null) => {
    if (!value) return;
    setCategoryId(value);
    const proposed = envelopeTargetFor(value);
    if (proposed) setTarget(proposed);
  };

  if (state.provisionExhausted && !exhaustionResolved) {
    return (
      <ProvisionExhaustionPrompt
        provisionId={state.provisionExhausted.provisionId}
        label={state.provisionExhausted.label}
        onResolved={() => {
          setExhaustionResolved(true);
          onSuccess?.();
        }}
      />
    );
  }

  return (
    <form action={formAction}>
      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="amountEuros">Montant (€)</FieldLabel>
          <Input
            id="amountEuros"
            name="amountEuros"
            type="number"
            step="0.01"
            min="0"
            required
            autoFocus
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="place">Lieu</FieldLabel>
          <Input id="place" name="place" placeholder="Monoprix" list="known-places" />
          <datalist id="known-places">
            {knownPlaces.map((place) => (
              <option key={place} value={place} />
            ))}
          </datalist>
        </Field>
        <Field>
          <FieldLabel htmlFor="description">Description</FieldLabel>
          <Input id="description" name="description" placeholder="Produits d'entretien" />
        </Field>
        <Field>
          <FieldLabel htmlFor="categoryId">Catégorie</FieldLabel>
          <Select name="categoryId" value={categoryId} onValueChange={selectCategory}>
            <SelectTrigger id="categoryId">
              <SelectValue placeholder="Catégorie" />
            </SelectTrigger>
            <SelectContent>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="target">Imputer à</FieldLabel>
          <Select name="target" value={target} onValueChange={(value) => value && setTarget(value)}>
            <SelectTrigger id="target">
              <SelectValue placeholder="Imputer à" />
            </SelectTrigger>
            <SelectContent>
              {envelopes.length > 0 ? (
                <SelectGroup>
                  <SelectLabel>Enveloppes</SelectLabel>
                  {envelopes.map((envelope) => (
                    <SelectItem key={envelope.id} value={`envelope:${envelope.id}`}>
                      {envelope.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : null}
              {provisions.length > 0 ? (
                <SelectGroup>
                  <SelectLabel>Provisions</SelectLabel>
                  {provisions.map((provision) => (
                    <SelectItem key={provision.id} value={`provision:${provision.id}`}>
                      {provision.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              ) : null}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="date">Date</FieldLabel>
          <Input
            id="date"
            name="date"
            type="date"
            required
            min={minDate}
            max={maxDate}
            defaultValue={defaultDate}
          />
        </Field>
        {state.status === "error" ? <FieldError>{state.message}</FieldError> : null}
        <Button type="submit" disabled={pending}>
          {pending ? "Ajout..." : "Ajouter la dépense"}
        </Button>
      </FieldGroup>
    </form>
  );
}
