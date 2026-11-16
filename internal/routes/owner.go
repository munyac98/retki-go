package routes

import "context"

// Owner scopes every private route operation to an account or a guest cookie.
// Guest credentials are hashed before reaching the route service or database.
type Owner struct {
	UserID    string
	GuestHash []byte
}

func (owner Owner) column() string {
	if owner.UserID == "" && len(owner.GuestHash) == 32 {
		return "routes.guest_owner_hash"
	}
	return "routes.owner_id"
}
func (owner Owner) value() any {
	if owner.UserID != "" {
		return owner.UserID
	}
	if len(owner.GuestHash) == 32 {
		return owner.GuestHash
	}
	return nil
}

func (service *Service) ForGuest(hash [32]byte) *Service {
	return &Service{store: service.store, engine: service.engine, guestHash: hash[:]}
}
func (service *Service) owner(userID string) Owner {
	return Owner{UserID: userID, GuestHash: service.guestHash}
}

// ClaimGuestRoutes moves browser-owned routes into the authenticated library.
func (service *Service) ClaimGuestRoutes(ctx context.Context, hash [32]byte, userID string) error {
	if userID == "" {
		return ErrInvalidInput
	}
	return service.store.ClaimGuestRoutes(ctx, hash[:], userID)
}
