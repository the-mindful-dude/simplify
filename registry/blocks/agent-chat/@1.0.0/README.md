# Agent Chat

A controlled React conversation interface. It owns presentation and input state only; the consuming application owns network transport, authentication, authorization and durable conversation state.

## Usage

Provide the messages currently visible to the user and an onSend callback that submits to an authenticated application endpoint.

```tsx
<AgentChat
  messages={messages}
  onSend={sendToAuthenticatedEndpoint}
  isLoading={isPending}
  error={errorMessage}
/>
```

The block depends on the independently installable Button and Input assets. It does not import database or model-provider code into the browser.
