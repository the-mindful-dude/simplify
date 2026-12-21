export type GitHubErrorCode =
  | 'config_missing'
  | 'config_invalid'
  | 'auth_failed'
  | 'installation_not_found'
  | 'installation_suspended'
  | 'repository_not_found'
  | 'repository_already_linked'
  | 'library_already_linked'
  | 'account_mismatch'
  | 'account_connection_not_found'
  | 'account_connection_inactive'
  | 'repository_ref_not_found'
  | 'repository_file_not_found'
  | 'repository_file_invalid'
  | 'manifest_path_invalid'
  | 'signature_invalid'
  | 'payload_invalid'
  | 'payload_too_large'
  | 'delivery_duplicate'
  | 'unsupported_event';

export class GitHubIntegrationError extends Error {
  readonly code: GitHubErrorCode;

  constructor(code: GitHubErrorCode, message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'GitHubIntegrationError';
    this.code = code;
  }
}
