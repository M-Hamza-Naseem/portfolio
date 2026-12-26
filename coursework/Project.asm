[org 0x0100]

jmp start

ITEMS       equ 5
MAXQTY      equ 50
DISC_LIMIT  equ 1000
DISC_RATE   equ 10

prices      dw 250, 180, 220, 150, 300
names       dw n_rice, n_sugar, n_milk, n_bread, n_eggs
qty         dw 0, 0, 0, 0, 0
order_list  db 0, 0, 0, 0, 0
count       dw 0
subtotal    dw 0
discount    dw 0
final_amt   dw 0
inbuf       db 5, 0, 0, 0, 0, 0, 0

n_rice      db 'Rice      $'
n_sugar     db 'Sugar     $'
n_milk      db 'Milk      $'
n_bread     db 'Bread     $'
n_eggs      db 'Eggs      $'

double_line db '================================', 13, 10, '$'
single_line db '--------------------------------', 13, 10, '$'
menu_title  db '      GROCERY STORE MENU', 13, 10, '$'
menu_head   db 'No. Product      Price (Rs.)', 13, 10, '$'
menu_done   db '0.  Finish and show bill', 13, 10, '$'
dot_space   db '.  $'
ask_item    db 'Select product (0-5): $'
ask_qty     db 'Enter quantity (1-$'
ask_end     db '): $'
bad_item    db 'Invalid choice. Enter 0 to 5.', 13, 10, '$'
bad_qty     db 'Invalid quantity.', 13, 10, '$'
full_msg    db 'Limit of 50 reached for this item.', 13, 10, '$'
added_msg   db 'Added: $'
rs_msg      db 'Rs. $'
none_msg    db 'No items selected. Goodbye.', 13, 10, '$'
bill_title  db '       GROCERY STORE BILL', 13, 10, '$'
bill_head   db 'Product      Price  Qty   Amount', 13, 10, '$'
sub_msg     db 'Subtotal               $'
disc_msg    db 'Discount               $'
final_msg   db 'Final Amount           $'
crlf        db 13, 10, '$'

start:
    call clear_screen

menu_loop:
    call show_menu
    mov dx, ask_item
    call print_str
    call read_number
    jnc check_zero
    jmp wrong_item
check_zero:
    cmp ax, 0
    jne check_range
    jmp finish
check_range:
    cmp ax, ITEMS
    jg wrong_item

    dec ax
    mov si, ax
    shl si, 1
    mov bx, MAXQTY
    sub bx, [qty+si]
    cmp bx, 0
    je item_full

get_qty:
    mov dx, ask_qty
    call print_str
    mov ax, bx
    push bx
    xor bx, bx
    call print_num
    pop bx
    mov dx, ask_end
    call print_str
    call read_number
    jc wrong_qty
    cmp ax, 1
    jl wrong_qty
    cmp ax, bx
    jg wrong_qty

    cmp word [qty+si], 0
    jne add_qty
    mov di, [count]
    mov cx, si
    mov [order_list+di], cl
    inc word [count]

add_qty:
    add [qty+si], ax
    push word [prices+si]
    push ax
    call calc_amount
    mov dx, added_msg
    call print_str
    mov dx, [names+si]
    call print_str
    mov dx, rs_msg
    call print_str
    xor bx, bx
    call print_num
    call new_line
    jmp menu_loop

wrong_qty:
    mov dx, bad_qty
    call print_str
    jmp get_qty

wrong_item:
    mov dx, bad_item
    call print_str
    jmp menu_loop

item_full:
    mov dx, full_msg
    call print_str
    jmp menu_loop

finish:
    cmp word [count], 0
    je no_items
    call calc_subtotal
    call apply_discount
    call show_bill
    jmp exit_program

no_items:
    mov dx, none_msg
    call print_str

exit_program:
    mov ax, 0x4C00
    int 0x21

clear_screen:
    push ax
    mov ax, 0x0003
    int 0x10
    pop ax
    ret

print_str:
    push ax
    mov ah, 0x09
    int 0x21
    pop ax
    ret

print_char:
    push ax
    mov ah, 0x02
    int 0x21
    pop ax
    ret

new_line:
    push dx
    mov dx, crlf
    call print_str
    pop dx
    ret

print_num:
    push ax
    push bx
    push cx
    push dx
    push si
    xor cx, cx
    mov si, 10
split_digit:
    xor dx, dx
    div si
    push dx
    inc cx
    cmp ax, 0
    jne split_digit
    sub bx, cx
pad_space:
    cmp bx, 0
    jle show_digit
    mov dl, ' '
    call print_char
    dec bx
    jmp pad_space
show_digit:
    pop dx
    add dl, '0'
    call print_char
    loop show_digit
    pop si
    pop dx
    pop cx
    pop bx
    pop ax
    ret

read_number:
    push bx
    push cx
    push dx
    push si
    mov dx, inbuf
    mov ah, 0x0A
    int 0x21
    call new_line
    xor ax, ax
    xor cx, cx
    mov cl, [inbuf+1]
    cmp cx, 0
    je not_number
    mov si, inbuf+2
next_digit:
    mov bl, [si]
    cmp bl, '0'
    jl not_number
    cmp bl, '9'
    jg not_number
    sub bl, '0'
    xor bh, bh
    mov dx, 10
    mul dx
    add ax, bx
    inc si
    loop next_digit
    clc
    jmp read_done
not_number:
    stc
read_done:
    pop si
    pop dx
    pop cx
    pop bx
    ret

calc_amount:
    push bp
    mov bp, sp
    push dx
    mov ax, [bp+6]
    mul word [bp+4]
    pop dx
    pop bp
    ret 4

show_menu:
    push ax
    push bx
    push cx
    push dx
    push si
    call new_line
    mov dx, double_line
    call print_str
    mov dx, menu_title
    call print_str
    mov dx, double_line
    call print_str
    mov dx, menu_head
    call print_str
    mov cx, ITEMS
    xor si, si
    mov ax, 1
menu_row:
    xor bx, bx
    call print_num
    mov dx, dot_space
    call print_str
    mov dx, [names+si]
    call print_str
    push ax
    mov ax, [prices+si]
    mov bx, 8
    call print_num
    pop ax
    call new_line
    add si, 2
    inc ax
    loop menu_row
    mov dx, menu_done
    call print_str
    mov dx, single_line
    call print_str
    pop si
    pop dx
    pop cx
    pop bx
    pop ax
    ret

calc_subtotal:
    push ax
    push bx
    push cx
    push di
    mov cx, [count]
    xor di, di
sum_next:
    xor bx, bx
    mov bl, [order_list+di]
    push word [prices+bx]
    push word [qty+bx]
    call calc_amount
    add [subtotal], ax
    inc di
    loop sum_next
    pop di
    pop cx
    pop bx
    pop ax
    ret

apply_discount:
    push ax
    push bx
    push dx
    mov ax, [subtotal]
    cmp ax, DISC_LIMIT
    jb set_final
    mov bx, DISC_RATE
    mul bx
    mov bx, 100
    div bx
    mov [discount], ax
set_final:
    mov ax, [subtotal]
    sub ax, [discount]
    mov [final_amt], ax
    pop dx
    pop bx
    pop ax
    ret

show_bill:
    push ax
    push bx
    push cx
    push dx
    push si
    push di
    call clear_screen
    mov dx, double_line
    call print_str
    mov dx, bill_title
    call print_str
    mov dx, double_line
    call print_str
    mov dx, bill_head
    call print_str
    mov dx, single_line
    call print_str
    mov cx, [count]
    xor di, di
bill_row:
    xor bx, bx
    mov bl, [order_list+di]
    mov si, bx
    mov dx, [names+si]
    call print_str
    mov ax, [prices+si]
    mov bx, 8
    call print_num
    mov ax, [qty+si]
    mov bx, 5
    call print_num
    push word [prices+si]
    push word [qty+si]
    call calc_amount
    mov bx, 9
    call print_num
    call new_line
    inc di
    loop bill_row
    mov dx, single_line
    call print_str
    mov bx, 9
    mov dx, sub_msg
    call print_str
    mov ax, [subtotal]
    call print_num
    call new_line
    mov dx, disc_msg
    call print_str
    mov ax, [discount]
    call print_num
    call new_line
    mov dx, single_line
    call print_str
    mov dx, final_msg
    call print_str
    mov ax, [final_amt]
    call print_num
    call new_line
    mov dx, double_line
    call print_str
    pop di
    pop si
    pop dx
    pop cx
    pop bx
    pop ax
    ret