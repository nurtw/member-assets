/**
 * @nurtw/domain — framework-independent domain rules.
 *
 * ARCHITECTURE.md Decision 3.2: this package must not depend on NestJS, Prisma, or
 * Next.js. It holds the rules that carry the greatest correctness risk — plate
 * normalisation, disclosure projection, status-transition validity, and identifier
 * generation — so they remain independently testable and survive a framework change.
 *
 * Adding a dependency on a framework here is a design error, not a convenience.
 */

export {
  InvalidPlateNumberError,
  MAX_NORMALIZED_PLATE_LENGTH,
  MIN_NORMALIZED_PLATE_LENGTH,
  isNormalizedPlateNumber,
  normalizePlateNumber,
  tryNormalizePlateNumber,
} from './plate-number.js';

export {
  InvalidOrganisationPathError,
  PATH_SEPARATOR,
  anyScopeContains,
  buildOrganisationPath,
  scopeContains,
  type OrganisationPath,
} from './permissions/organisation-scope.js';

export {
  decidePermission,
  hasPermission,
  hasPermissionAnywhere,
  listEffectivePermissions,
  type PermissionAssignments,
  type PermissionCode,
  type PermissionDecision,
  type PermissionQuery,
  type ScopedPermission,
} from './permissions/effective-permissions.js';

export {
  GRANT_ONLY_PERMISSIONS,
  MAX_PASSWORD_LENGTH,
  MIN_PASSWORD_LENGTH,
  NEVER_GRANTED_PERMISSIONS,
  SECOND_FACTOR_PERMISSIONS,
  escalations,
  isGrantOnly,
  isNeverGranted,
  needsSecondFactor,
  passwordProblems,
} from './permissions/accounts.js';

export {
  InvalidHierarchyError,
  ORGANISATION_LEVELS,
  assertMoveIsAcyclic,
  assertValidPlacement,
  canContain,
  childLevelOf,
  childPath,
  idFromPath,
  isMoveAcyclic,
  isOrganisationLevel,
  levelDepth,
  outermostScopes,
  parentLevelOf,
  parentPathOf,
  rewriteDescendantPath,
  type OrganisationLevel,
} from './organisation/hierarchy.js';

export {
  IDENTIFIER_ALPHABET,
  InvalidIdentifierError,
  checkSymbol,
  formatIdentifier,
  generateIdentifier,
  isValidIdentifier,
  normalizeIdentifier,
  parseIdentifier,
  type RandomByteSource,
} from './identifiers/human-identifier.js';

export {
  APPLICATION_STATUSES,
  InvalidStatusTransitionError,
  MEMBER_STATUSES,
  assertMemberTransition,
  canTransitionMember,
  correctionRight,
  isMemberFinal,
  isMemberInGoodStanding,
  type ApplicationStatus,
  type CorrectionRight,
  type MemberStatus,
} from './membership/status.js';

export {
  InvalidPhoneNumberError,
  NIGERIA_COUNTRY_CODE,
  formatNigerianPhone,
  isNigerianPhone,
  normalizeNigerianPhone,
  tryNormalizeNigerianPhone,
} from './contact/phone-number.js';

export {
  CARD_STATUSES,
  InvalidCardTransitionError,
  LIVE_CARD_STATUSES,
  REPLACEABLE_CARD_STATUSES,
  assertCardTransition,
  canTransitionCard,
  expiryDateFor,
  isCardFinal,
  isCardIssued,
  isCardLive,
  isCardReplaceable,
  isCardVerifiable,
  type CardStatus,
} from './card/status.js';

export {
  CARD_ADDRESS_LENGTH,
  suggestCardAddress,
} from './card/display-address.js';

export {
  DECLARABLE_STATUSES,
  DECLARATION_STATUSES,
  InvalidDeclarationTransitionError,
  RECORD_BLOCKING_STATUSES,
  WITHHELD_STATUSES,
  assertDeclarationTransition,
  blocksNewRecord,
  canTransitionDeclaration,
  isDeclarationFinal,
  isDeclarable,
  isDeclarationLive,
  isUndeclarable,
  isWithheld,
  statusChangeTarget,
  statusOnDeclaring,
  statusOnLifting,
  statusOnUndeclaring,
  type DeclarationStatus,
} from './vehicle/status.js';

export {
  ONBOARDING_DEFAULT_DAYS,
  ONBOARDING_KINDS,
  ONBOARDING_MAX_DAYS,
  countOnboarded,
  countStickersAssigned,
  firstAttachments,
  lagosDay,
  lagosDayBegins,
  readDayRange,
  readOfficerRange,
  shareOf,
  tallyOnboarding,
  type DayRange,
  type OfficerRange,
  type OnboardedCount,
  type OnboardingEvent,
  type OnboardingKind,
  type OnboardingRow,
  type StickerAssigned,
  type StickerAttachment,
} from './report/onboarding.js';

export {
  stickerOriginGroup,
  type StickerOriginGroup,
} from './sticker/origin-group.js';

export {
  FIELDS_LOCKED_TO_ONE_EDIT,
  importedEditRight,
  type ImportedEditRight,
} from './vehicle/imported-edit.js';

export { driverLinkRight, type DriverLinkRight } from './vehicle/driver-link.js';

export {
  IMPORTED_REACH_PERMISSIONS,
  isImportedReachPermission,
  reachesVehicle,
  unitMayBeSet,
  type ImportedReachPermission,
} from './vehicle/imported-reach.js';

export {
  takesTurn,
  turnDeclares,
  type TurnCandidate,
} from './vehicle/alternate-declaration.js';

export {
  driverMatch,
  ONBOARDING_SEARCH_FIELDS,
  onboardingSearchFields,
} from './onboarding/onboarding.js';

export {
  DEFAULT_FEE_SCHEDULES,
  calculateContractorFee,
  calculateFees,
  type ContractorFeeRule,
  type FeeCalculationInput,
  type FeeCalculationResult,
  type PaystackFeeSchedule,
} from './payments/fee-rule.js';

export {
  resolveFeeAmountAtKobo,
  resolveFeeAmountKobo,
  type FeeAmountChange,
} from './payments/fee-amount.js';

export {
  DUES_STATUSES,
  addTwelveMonths,
  lagosMonthLabel,
  levySchedule,
  membershipCover,
  routeTypeInForce,
  type DuesStatus,
  type LevyMonth,
  type LevySchedule,
  type MembershipCover,
  type MembershipPayment,
  type RouteTypeChange,
} from './payments/dues.js';

export {
  ALLOCATION_ORDERS,
  allocateCredit,
  parseAllocationOrder,
  type Allocation,
  type AllocationOrder,
  type AllocationResult,
  type OutstandingDue,
} from './payments/allocation.js';

export {
  amountToSendKobo,
  dedicatedCreditKobo,
  percentageToBasisPoints,
} from './payments/dedicated-amount.js';

export {
  isPayLinkCode,
  PAY_LINK_CODE_PATTERN,
  PAY_LINK_FEE_TYPES,
  PAY_LINK_SUBJECTS,
  payLinkLabel,
  payLinkOffers,
  type PayLinkSubject,
} from './payments/pay-link.js';

export {
  InvalidStickerTransitionError,
  STICKER_STATUSES,
  assertStickerTransition,
  canTransitionSticker,
  isStickerAttached,
  isStickerFinal,
  isStickerVerifiable,
  type StickerStatus,
} from './sticker/status.js';

export {
  ONBOARDING_FEE_TYPE_CODES,
  checkAttachment,
  requiredOnboardingFeeType,
  stickerOrigin,
  type AttachmentCheck,
  type AttachmentContext,
  type AttachmentPayment,
  type AttachmentRefusalReason,
  type OnboardingFeeTypeCode,
  type StickerOrigin,
} from './sticker/attachment.js';

export {
  IN_STOCK_COPY,
  RECOGNISED_NOT_ATTACHED_COPY,
  LEGACY_ATTACHED_COPY,
  WITHDRAWN_COPY,
  describeLegacyBarcode,
  isHeldBarcode,
  stickerStockStanding,
  type LegacyBarcodeReading,
  type LegacyRegisterEntry,
  type StickerStockStanding,
} from './sticker/legacy-lookup.js';

export {
  isLegacyBarcode,
  looksLikeStickerCode,
  stickerCodeFromScan,
} from './sticker/scanned-code.js';

export {
  decodeAndVerifyQrPayload,
  encodeQrPayload,
  stickerCodeScheme,
  type HmacSigner,
  type QrPayload,
  type QrVerificationResult,
} from './sticker/qr-signing.js';

export {
  NEW_STICKERS_IN_USE,
  STICKER_OFFERS,
  stickerCanBeGiven,
  stickerOffer,
  type StickerOffer,
} from './sticker/offer.js';

export {
  MATCH_STATEMENTS,
  NOT_VERIFIED_REASONS,
  NO_MATCH_STATEMENT,
  VERIFICATION_CRITERIA,
  VERIFICATION_LIMITATION,
  decideVerification,
  discloseReasons,
  type DisclosedReason,
  type NotVerifiedReason,
  type VerificationCriteria,
  type VerificationFacts,
  type VerificationSticker,
  type VerificationVehicle,
  type VerificationVerdict,
} from './verification/verdict.js';

export {
  EXTERNAL_VERIFICATION_FIELDS,
  VERIFICATION_FIELDS,
  VERIFICATION_FIELD_NAMES,
  isExternalVerificationField,
  projectVerification,
  type ExternalVerificationField,
  type ProjectedVerification,
  type VerificationChannel,
  type VerificationField,
  type VerificationFieldTier,
  type VerificationValues,
} from './verification/projection.js';

export {
  MEMBERSHIP_LIMITATION,
  MEMBERSHIP_MATCH_STATEMENT,
  MEMBERSHIP_NOT_VERIFIED_REASONS,
  decideMembershipVerification,
  type MembershipFacts,
  type MembershipLookup,
  type MembershipNotVerifiedReason,
  type MembershipVerdict,
} from './verification/membership.js';

export {
  EXTERNAL_CHECKS,
  EXTERNAL_CHECK_FIELDS,
  EXTERNAL_RECORD_TYPES,
  EXTERNAL_RESULTS,
  externalCheckFields,
  externalLimitation,
  externalStatement,
  type ExternalCheck,
  type ExternalResult,
} from './verification/external.js';

export {
  API_CLIENT_STATUSES,
  API_TOKEN_STATES,
  InvalidApiClientTransitionError,
  STORED_API_CLIENT_STATUSES,
  TOKEN_ROTATION_OVERLAPS,
  TOKEN_ROTATION_OVERLAP_CODES,
  apiClientStanding,
  apiTokenState,
  assertApiClientTransition,
  canApiClientAuthenticate,
  canTransitionApiClient,
  isApiClientFinal,
  isApiTokenUsable,
  isTokenExpiringSoon,
  retirementFor,
  type ApiClientStatus,
  type ApiTokenFacts,
  type ApiTokenState,
  type StoredApiClientStatus,
  type TokenRotationOverlap,
} from './api-client/status.js';

export {
  APPLICANT_CONFIRMATIONS,
  PORTAL_USAGE_CLASSES,
  applicationExpiresAt,
  emptyUsageTally,
  isApplicationExpired,
  portalUsageClass,
  type ApplicantConfirmation,
  type PortalUsageClass,
} from './api-client/portal.js';

export {
  INVITATION_CODE_PATTERN,
  INVITATION_STANDINGS,
  invitationExpiresAt,
  invitationStanding,
  isInvitationCode,
  type InvitationStanding,
} from './api-client/invitation.js';

export {
  ipInRange,
  ipInRanges,
  isValidIpRange,
  parseIpAddress,
  parseIpRange,
  type IpVersion,
  type ParsedIpAddress,
  type ParsedIpRange,
} from './network/ip-range.js';

export {
  RATE_LIMIT_REFUSALS,
  RATE_LIMIT_ROUTE_CLASSES,
  bucketRetryAfterSeconds,
  dailyRetryAfterSeconds,
  effectiveDailyQuota,
  hourStart,
  hourlyRetryAfterSeconds,
  lagosDayStart,
  ratePerMinute,
  routeClassForScope,
  secondsUntil,
  windowStart,
  type RateLimitQuotas,
  type RateLimitRefusal,
  type RateLimitRouteClass,
} from './rate-limit/limits.js';

export {
  ABUSE_SIGNALS,
  OBSERVED_OUTCOMES,
  advanceSequence,
  detectAbuse,
  isAbuseSignal,
  isObservedOutcome,
  isPaused,
  pauseEnd,
  sequencePosition,
  tallyOutcome,
  type AbuseEvidence,
  type AbuseSignal,
  type AbuseThresholds,
  type ObservedOutcome,
  type SequencePosition,
  type SequenceState,
} from './rate-limit/detection.js';

export {
  AGGREGATE_LIMITATION,
  AGGREGATE_STATEMENT,
  REPORTING_PERIOD_KINDS,
  SUPPRESSED,
  filteredTotal,
  hasPeriodBegun,
  isCountedAt,
  parseReportingPeriod,
  periodCountedAt,
  recentQuarters,
  roundToNearest,
  type CountableVehicle,
  type FilteredTotal,
  type ReportingPeriod,
  type ReportingPeriodKind,
} from './aggregate/totals.js';

export {
  SMS_LONGEST_VALUES,
  SMS_MAX_PARTS,
  SMS_PLACEHOLDERS,
  SMS_RETRY_DELAYS_MS,
  SMS_STALE_AFTER_MS,
  SMS_TEMPLATE_DEFAULTS,
  SMS_TEMPLATE_KEYS,
  checkSmsTemplate,
  nextSmsAttempt,
  nonSmsCharacters,
  renderSmsTemplate,
  smsDate,
  smsDeliveryOutcome,
  smsLastFour,
  smsNaira,
  smsParts,
  smsRecipient,
  type SmsDeliveryOutcome,
  type SmsPlaceholder,
  type SmsTemplateIssue,
  type SmsTemplateKey,
  type SmsValues,
} from './notifications/sms.js';
