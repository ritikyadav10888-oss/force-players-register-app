# Player Data Deduplication Implementation

## Overview
Implemented a comprehensive player data deduplication strategy using Firebase Firestore. Players are now uniquely identified by their mobile number in a `master_players` collection, ensuring a single source of truth while maintaining tournament-specific entries.

## Key Features Implemented

### 1. Phone Number Sanitization
- **Location**: `app/tournament/[id].js`
- Removes all non-digit characters from phone input
- Automatically strips country code (+91) if present
- Validates that the final number is exactly 10 digits
- Example: `+91 98765 43210` → `9876543210`

### 2. Master Player Database (Upsert Logic)
- **Collection**: `master_players/{phoneNumber}`
- Uses sanitized phone number as Document ID
- Implements "upsert" pattern using `setDoc` with `{ merge: true }`
- **Fields stored**:
  - `phoneNumber`: Sanitized 10-digit number
  - `playerName`: Latest registered name
  - `latestTeamName`: Most recent team name
  - `age`: Current age
  - `lastActiveAt`: Timestamp of last registration

### 3. Tournament-Specific Entries
- **Collection**: `tournaments/{id}/players`
- Maintains separate records for each tournament registration
- Links to master record via `masterPlayerId` field
- Allows organizers to see all participants in their specific events

### 4. Owner Dashboard Update
- **Location**: `app/(owner)/players.js`
- Now fetches from `master_players` collection
- Displays unique players only (no duplicates)
- Shows last activity date instead of registration date
- Updated UI labels to reflect "Master Player Database"

### 5. Security Rules
- **Location**: `firestore.rules`
- Added `master_players` collection rules:
  - Public can create/update (for registration flow)
  - Validates Document ID matches phone number field
  - Enforces 10-digit phone number format
  - Requires essential fields (phoneNumber, playerName, age)
  - Only Owners can read and delete

## Data Flow

### New Player Registration
1. User enters details including phone number
2. Phone number is sanitized (remove +91, spaces, etc.)
3. System creates/updates `master_players/{sanitizedPhone}`
4. System creates new entry in `tournaments/{id}/players`
5. Both operations succeed → Registration complete

### Returning Player Registration
1. User enters same phone number for different tournament
2. Phone number is sanitized
3. System **updates** existing `master_players/{sanitizedPhone}` record
4. System creates **new** entry in `tournaments/{id}/players`
5. Owner sees only ONE unique player
6. Organizer sees ALL registrations for their tournament

## Testing Checklist

- [ ] Register new player with phone `9876543210`
  - Verify document created in `master_players/9876543210`
  - Verify document created in `tournaments/{id}/players`
  
- [ ] Register same player (9876543210) for different tournament
  - Verify `master_players/9876543210` is UPDATED (not duplicated)
  - Verify NEW document in `tournaments/{id}/players`
  
- [ ] Register with formatted number `+91 98765 43210`
  - Verify document ID is `9876543210` (sanitized)
  
- [ ] Check Owner Dashboard
  - Verify player appears only ONCE
  - Verify "Master Player Database" title
  - Verify last active date is shown
  
- [ ] Check Organizer Dashboard
  - Verify organizer sees all registrations for their tournament
  - Verify duplicate players (across tournaments) are visible

## Migration Notes

⚠️ **Important**: This implementation affects NEW registrations only. Existing player data in tournament subcollections will NOT be automatically migrated to `master_players`.

If you need to migrate existing data, you can create a migration script that:
1. Queries all `tournaments/{id}/players` collections
2. For each player, sanitizes their phone number
3. Upserts into `master_players/{sanitizedPhone}`

## Files Modified

1. `app/tournament/[id].js` - Registration logic with sanitization and upsert
2. `app/(owner)/players.js` - Owner dashboard to fetch from master_players
3. `firestore.rules` - Security rules for master_players collection

## Benefits

✅ **No Duplicate Players**: Each person appears once in the master database
✅ **Data Sanitization**: Consistent phone number format across the platform
✅ **Scalable**: Owner can see total unique talent pool
✅ **Organizer View Preserved**: Organizers still see all their tournament participants
✅ **Secure**: Proper validation and access control via Firestore rules
