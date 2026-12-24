"""CS-301 Programming Task: Randomized Quicksort & Partition Counter."""
import random

def quicksort(arr):
    if len(arr) <= 1:
        return arr
    pivot = random.choice(arr)  # Avoid worst-case O(n^2) on sorted input
    left = [x for x in arr if x < pivot]
    mid = [x for x in arr if x == pivot]
    right = [x for x in arr if x > pivot]
    return quicksort(left) + mid + quicksort(right)

if __name__ == '__main__':
    sample = [14, 7, 23, 3, 42, 18, 9]
    print('Sorted:', quicksort(sample))
