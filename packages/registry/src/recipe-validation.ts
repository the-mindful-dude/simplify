import type { RecipeComposition } from '@simplify-dev/schemas';

import type { ValidationIssue } from './validation.js';

function issue(path: string, message: string, keyword: string): ValidationIssue {
  return { path, message, keyword };
}

/**
 * Enforces cross-reference invariants that JSON Schema cannot express:
 * component identity, capability ownership, and setup/configuration uniqueness.
 */
export function validateRecipeComposition(composition: RecipeComposition): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const components = new Map(composition.components.map((component) => [component.id, component]));
  const componentIds = new Set<string>();
  const componentOrders = new Set<number>();
  const configurationKeys = new Set<string>();
  const setupIds = new Set<string>();
  const setupOrders = new Set<number>();
  const alternativeCapabilities = new Set<string>();
  const boundRequirements = new Set<string>();

  for (const [index, component] of composition.components.entries()) {
    if (componentIds.has(component.id)) {
      issues.push(
        issue(
          `/composition/components/${index}/id`,
          `Component "${component.id}" is declared more than once.`,
          'duplicateRecipeComponent',
        ),
      );
    }
    componentIds.add(component.id);
    if (componentOrders.has(component.order)) {
      issues.push(
        issue(
          `/composition/components/${index}/order`,
          `Component order "${component.order}" is assigned more than once.`,
          'duplicateRecipeOrder',
        ),
      );
    }
    componentOrders.add(component.order);
  }

  for (const [index, binding] of composition.bindings.entries()) {
    const consumer = components.get(binding.consumer);
    const provider = components.get(binding.provider);
    if (!consumer) {
      issues.push(
        issue(
          `/composition/bindings/${index}/consumer`,
          `Binding consumer "${binding.consumer}" is not a declared recipe component.`,
          'unknownRecipeComponent',
        ),
      );
    }
    if (!provider) {
      issues.push(
        issue(
          `/composition/bindings/${index}/provider`,
          `Binding provider "${binding.provider}" is not a declared recipe component.`,
          'unknownRecipeComponent',
        ),
      );
    }
    if (consumer && !consumer.requires?.includes(binding.capability)) {
      issues.push(
        issue(
          `/composition/bindings/${index}/capability`,
          `Consumer "${binding.consumer}" does not require capability "${binding.capability}".`,
          'undeclaredRequiredCapability',
        ),
      );
    }
    if (provider && !provider.provides?.includes(binding.capability)) {
      issues.push(
        issue(
          `/composition/bindings/${index}/capability`,
          `Provider "${binding.provider}" does not provide capability "${binding.capability}".`,
          'capabilityNotProvided',
        ),
      );
    }
    const requirementKey = `${binding.consumer}\\0${binding.capability}`;
    if (boundRequirements.has(requirementKey)) {
      issues.push(
        issue(
          `/composition/bindings/${index}`,
          `Capability "${binding.capability}" for "${binding.consumer}" is bound more than once.`,
          'duplicateCapabilityBinding',
        ),
      );
    }
    boundRequirements.add(requirementKey);
  }

  for (const [index, component] of composition.components.entries()) {
    for (const capability of component.requires ?? []) {
      const hasAlternative = composition.alternatives.some(
        (alternative) =>
          alternative.capability === capability &&
          alternative.componentIds.some((id) => {
            const candidate = components.get(id);
            return candidate?.provides?.includes(capability) === true;
          }),
      );
      if (!boundRequirements.has(`${component.id}\\0${capability}`) && !hasAlternative) {
        issues.push(
          issue(
            `/composition/components/${index}/requires`,
            `Required capability "${capability}" for "${component.id}" has no binding or declared alternative.`,
            'unboundCapability',
          ),
        );
      }
    }
  }

  for (const [index, alternative] of composition.alternatives.entries()) {
    if (alternativeCapabilities.has(alternative.capability)) {
      issues.push(
        issue(
          `/composition/alternatives/${index}/capability`,
          `Alternatives for "${alternative.capability}" are declared more than once.`,
          'duplicateCapabilityAlternative',
        ),
      );
    }
    alternativeCapabilities.add(alternative.capability);
    for (const [candidateIndex, id] of alternative.componentIds.entries()) {
      const candidate = components.get(id);
      if (!candidate) {
        issues.push(
          issue(
            `/composition/alternatives/${index}/componentIds/${candidateIndex}`,
            `Alternative component "${id}" is not declared in the recipe.`,
            'unknownRecipeComponent',
          ),
        );
      } else if (!candidate.provides?.includes(alternative.capability)) {
        issues.push(
          issue(
            `/composition/alternatives/${index}/componentIds/${candidateIndex}`,
            `Alternative component "${id}" does not provide "${alternative.capability}".`,
            'capabilityNotProvided',
          ),
        );
      }
    }
  }

  for (const [index, input] of composition.configuration.entries()) {
    if (configurationKeys.has(input.key)) {
      issues.push(
        issue(
          `/composition/configuration/${index}/key`,
          `Configuration key "${input.key}" is declared more than once.`,
          'duplicateConfigurationKey',
        ),
      );
    }
    configurationKeys.add(input.key);
    if (input.secret && input.example && /(password|token|secret|key)=/i.test(input.example)) {
      issues.push(
        issue(
          `/composition/configuration/${index}/example`,
          'Secret configuration examples must not contain credential-like assignments.',
          'secretExample',
        ),
      );
    }
  }

  for (const [index, step] of composition.setup.entries()) {
    if (setupIds.has(step.id)) {
      issues.push(
        issue(
          `/composition/setup/${index}/id`,
          `Setup step "${step.id}" is declared more than once.`,
          'duplicateSetupStep',
        ),
      );
    }
    setupIds.add(step.id);
    if (setupOrders.has(step.order)) {
      issues.push(
        issue(
          `/composition/setup/${index}/order`,
          `Setup order "${step.order}" is assigned more than once.`,
          'duplicateSetupOrder',
        ),
      );
    }
    setupOrders.add(step.order);
  }

  return issues;
}
