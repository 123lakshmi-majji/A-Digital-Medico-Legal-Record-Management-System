import { useState, useContext } from 'react';
import { Bell, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Button } from '../ui/button';
import { NotificationContext } from '../../contexts/NotificationContext';
import { motion, AnimatePresence } from 'framer-motion';

const NotificationDropdown = () => {
  const { notifications, unreadCount, markAsRead, removeNotification } = useContext(NotificationContext);
  const [open, setOpen] = useState(false);

  // For debugging – log current notifications
  console.log('📢 Notifications in dropdown:', notifications);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell size={20} />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 h-2 w-2 bg-red-500 rounded-full" />
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-80 p-0" align="end">
        <div className="p-3 border-b">
          <h4 className="font-semibold">Notifications</h4>
        </div>

        <div className="max-h-80 overflow-y-auto">
          <AnimatePresence>
            {notifications.length === 0 ? (
              <p className="p-4 text-center text-muted-foreground">No new notifications</p>
            ) : (
              notifications.map(notif => (
                <motion.div
                  key={notif.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className={`p-3 border-b hover:bg-muted cursor-pointer ${
                    !notif.read ? 'bg-primary/5' : ''
                  }`}
                  onClick={() => markAsRead(notif.id)}
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <p className="text-sm font-medium">{notif.title}</p>
                      <p className="text-xs text-muted-foreground">{notif.description}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(notif.createdAt).toLocaleTimeString()}
                      </p>
                    </div>

                    {/* 👇 Close button – removes ONLY this notification */}
                    <button
                      className="text-xs text-muted-foreground hover:text-red-500 ml-2"
                      onClick={(e) => {
                        e.stopPropagation(); // prevent marking as read
                        console.log('🗑️ Close clicked for id:', notif.id);
                        removeNotification(notif.id);
                      }}
                    >
                      Close
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export default NotificationDropdown;